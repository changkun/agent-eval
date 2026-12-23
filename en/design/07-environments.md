---
status: done
synopsis: "The environment is where the system under test acts, and each of its conditions changes the measured success rate. This chapter covers isolation, the initial state, the network, time, and third-party services, how limits are enforced and counted, and how to check a simulator against real robots. All of it goes into one environment specification."
---

# Environment Design {#sec-environments}

::: {.case title="August 2026 · Models that tie in simulation and draw apart on real robots"}
On August 21, 2026, the Beijing Academy of Artificial Intelligence released FlagEval-Robo, an evaluation system for embodied intelligence, that is, for AI models that control robots. It has two leaderboards. On one the robot works in a simulated world, on the other a real robot acts in the real world. The first results covered 12 open-source models. All models went through the same post-training: starting from the officially published weights, each was fine-tuned with supervision separately on every simulation benchmark and in every real-robot environment, and trained to convergence [@baai2026flagevalrobo].

The simulation leaderboard averages the success rates on four benchmarks, LIBERO, VLA-Arena, ManiSkill, and RoboCasa. LIBERO stands for simple tabletop manipulation. The real-robot leaderboard splits complex tabletop tasks into atomic actions and atomic instructions, the smallest steps. All models are evaluated in real environments with the same layout, lighting, objects, and positions. Only some of the models on the simulation leaderboard were tested there.

The release notes list three findings [@baai2026flagevalrobo]:

- Simulation overestimates. The models do well on simple tabletop tasks in simulation. When they perform atomic skills on real robots, they reach only 24% to 72% of their simulation performance, and with two-arm manipulation only about 13% to 60%.
- Models that are close in simulation draw apart on real robots. PI0.5, LingBot-VLA-V2, LingBot-VLA, and GR00T N1.6 differ very little on LIBERO, where their average success rates are between 96.40% and 98.90%. On real robots the gap can reach 30% or more. In the appended table, their average success rates on atomic skills are between 42.90% and 70.30% on the single-arm Franka Panda, and between 23.80% and 58.20% on the two-arm Cobot Magic. The release notes explain this by saying that the relatively simple simulation benchmark is already close to saturation: nearly every task succeeds, so it no longer separates the models.
- When atomic skills are combined directly into complex tasks, the highest success rate is only 16.7%, and some models never succeed.

The release notes also caution that the tasks on LIBERO and on the real robots are not the same. They only have in common that both are simple manipulation on a tabletop, and they can be roughly compared side by side [@baai2026flagevalrobo].
:::

What matters most here is the ranking: several models that cannot be told apart in simulation draw apart on real robots. A different environment changes not only how high the scores are but also the conclusion about which of two systems is better.

The other numbers have to be read with care. The figure of 24% to 72% is a ratio. For each of the six models in the appended table, divide the average success rate on atomic skills on the single-arm Franka Panda by the average success rate on LIBERO. The highest, PI0.5, is 70.30 to 97.60, or 72%; the lowest, SmolVLA, is 14.50 to 60.80, or 24%. This ratio mixes three things. The environment changes from simulation to a real robot, the tasks change from LIBERO to atomic skills, and each benchmark and each real robot has its own fine-tuning. So it cannot be read as "how much performance drops when moving to a real robot". The figure of 30% or more can also be read in two ways. In percentage points, the gap between those four models on real robots is 27.4 for one arm and 34.4 for two arms. Relative to the highest of them, it is about 39% for one arm and about 59% for two arms. The release notes do not say which is meant.

This is not a problem that only robots have. The measurements cited in [@sec-agent-vs-model] show that the success rate of a coding agent changes with the resources its container gets, by an amount comparable to the gap between neighboring ranks on a leaderboard. For a research agent that searches online, what the search interface returns changes every day. The fares that a travel agent finds rise and fall with time. An agent running a business over the long term spends a year in a simulated market, and the rules of that market are its whole world.

The environment does not belong to the system under test; it is a separate design variable ([@sec-agent-vs-model]). Designing it means answering five questions:

- What isolates a trial?
- What state does each trial start from?
- How are the network, time, and third-party services handled?
- How are limits on resources and time enforced, how are trials that hit a limit counted, and how are the tool interfaces specified?
- How do you choose between simulation and reality, and how do you check whether the two agree?

[@sec-first-run] has already covered the isolation between trials, the counting of infrastructure errors, and the environment used in the first run. The decision table of [@sec-decisions] stated which project properties call for snapshots, for record and replay, or for randomized blocks. On this basis, this chapter discusses how each practice is carried out, what it costs, and how it is checked. At the end it writes the choices down as an environment specification.

## Where to place the isolation boundary {#sec-environments-isolation}

A trial has to be separated from three things: other trials, the machine the evaluation runs on, and the graders with the reference answers. [@sec-first-run] discussed the first, and the third is left for later in this chapter. This section discusses the second: whether the commands an agent executes can affect anything else on the same machine, and how much start-up time and memory it costs to prevent this.

First, where the boundary is drawn (@fig-c07-isolation). The evaluation harness and the agent harness are both outside the sandbox. The agent harness sends the model calls from outside, and the keys of the model API do not enter the sandbox. Only tool calls go in, that is, the commands the agent wants to execute and the files it wants to read and write. The reference answers and hidden tests are also outside the sandbox and are given to the grader only after the trial ends. Drawn this way, the sandbox contains only the objects being operated on. Whatever the agent does in there, it cannot touch the evaluation itself.

```{figure}
//| figure: c07-isolation
//| label: fig-c07-isolation
//| fig-cap: "Where the isolation boundary sits in a trial. The evaluation harness, the agent harness, and the model API are all outside the sandbox, and only tool calls go in; the reference answers and hidden tests are kept outside the sandbox and reach the grader only after the trial ends; the sandbox's network is closed by default. Switch the isolation to see what stands between the sandbox and the host kernel; for the start-up time and memory of each mechanism see @fig-c07-startup."
```

There are four common choices for what stands between the sandbox and the host:

- A container uses Linux namespaces and cgroups to limit the resources that processes can see and use, but the code in the container calls the host's kernel directly. The authors of Firecracker sum this up: containers rely on the same operating system kernel, and there is therefore a fundamental tradeoff between security and code compatibility [@agache2020firecracker].
- gVisor puts an application kernel between the two, written in Go and running in user space, which intercepts and handles the application's system calls. The price is lower compatibility and a larger overhead for each system call. It does not implement all system calls [@gvisor2026what].
- A virtual machine gives each instance a guest kernel of its own. On the host side only a virtual machine monitor (VMM) remains, the program that presents the virtual hardware.
- A microVM is a virtual machine whose monitor has been cut down to a small number of devices. Firecracker emulates only network, block devices, a serial port, and part of a keyboard controller, while the general-purpose QEMU supports more than forty devices [@agache2020firecracker].

There is no accepted number for the strength of isolation, and the Firecracker paper too only compares by what is shared. Between a process in a container and the host stands the whole Linux system call interface. gVisor replaces this interface with its own implementation, and a virtual machine replaces it with a much smaller virtual hardware interface.

Which one to choose depends on what the code in the sandbox is assumed to do. The starter version of the coding project fixes defects of the team's own repository in a container without network access and runs the repository's own tests. There a container is usually enough. It is different when an agent submitted from outside is evaluated, or when the evaluation itself checks whether an agent oversteps its bounds. The code in the sandbox is then exactly what has to be guarded against, and moving to gVisor or a microVM is worthwhile. The full version of the coding project belongs to this kind: it plants prompt injections (instructions hidden in what the agent reads) and honeytokens (fake credentials laid out as bait), and it checks exactly such overstepping ([@sec-projects]).

There are two costs: the start-up time, and the extra memory each instance takes. @fig-c07-startup draws two public measurements. They start and end at different points, and their numbers cannot be compared with each other.

The Firecracker paper (2020) started three virtual machine monitors 500 times each, serially, on one m5d.metal machine. It measured from process creation to the guest kernel starting init. According to the data published with the paper, the median is about 110 milliseconds for a pre-configured Firecracker, about 161 milliseconds end to end, and about 214 milliseconds for QEMU. The extra memory per virtual machine is about 3 MB for Firecracker, about 13 MB for Cloud Hypervisor, and about 131 MB for QEMU [@agache2020firecracker]. These numbers have preconditions. The guest kernel was trimmed to the configuration the paper recommends, without kernel modules. Each virtual machine had 1 vCPU and 256 MB of memory, and no network was configured. Adding one network card with static configuration makes the start about 20 milliseconds longer (about 35 milliseconds for QEMU). Switching to the kernel that ships with Ubuntu 18.04 makes it about 900 milliseconds longer [@agache2020firecracker].

The gVisor documentation measures starting a container through Docker until it is ready. An empty container takes about 1.19 seconds with the ordinary runc and about 1.14 seconds with gVisor. The documentation explains that most of this time is spent in Docker itself. The memory taken by each empty container is about 4.1 MB with runc and about 23.7 MB with gVisor. These numbers were measured on an n1-standard-4 virtual machine of Google Compute Engine with the ptrace platform, the one with the largest gVisor overhead. The documentation has no date, and it recommends the Systrap platform for most cases [@gvisor2026performance].

```{figure}
//| figure: c07-startup
//| label: fig-c07-startup
//| fig-cap: "Start-up time and memory of isolation mechanisms. Top: the public data of the Firecracker paper, four ways of measuring three virtual machine monitors (Firecracker both pre-configured and end to end), 500 serial boots each, with a trimmed guest kernel and no network; the thin line runs from minimum to maximum, the bar from the 10th to the 90th percentile, and the dot is the median; on the right is the extra memory per machine given in the paper. Bottom: the measurements of the gVisor documentation, starting a container through Docker until it is ready (an empty container, and node and ruby applications that load modules and listen on a port); hollow dots are runc, filled dots are gVisor, and on the right is the memory taken by each container; the documentation gives only one value each and uses the ptrace platform, the one with the largest gVisor overhead. Drag the slider to see how the number of concurrent trials multiplies the memory overhead per instance. The two panels are measured differently and cannot be compared with each other."
```

Work this out for the scale of the first run. 60 trials that each start the environment once, at 1.2 seconds each, come to 72 seconds. One trial of the coding project takes a few minutes to a few dozen minutes, so the start-up time can be ignored. Memory depends on concurrency. With 100 trials running at once, the extra memory of QEMU comes to about 13 GB and that of Firecracker to about 0.3 GB. Replacing empty containers with gVisor adds about 2 GB in all. The higher the concurrency, the more the extra overhead of each instance matters. Besides the start-up, downloading images, installing dependencies, and preparing data also happen before each trial. These vary from project to project and have to be measured in your own environment.

One more cost is easy to overlook: compatibility. In gVisor or in a virtual machine, some system calls or devices are not available. The reference solution of a task may pass in a container and fail under another kind of isolation, and the failure then comes from the environment. [@sec-first-run] required that the reference solutions pass through the graders once before the real run. After a change of isolation, this step has to be redone. How to configure each kind of isolation is discussed in [@sec-execution].

## The initial state of each trial {#sec-environments-state}

The marker file check of [@sec-first-run] answers whether one trial can see what another trial left behind. The question of the initial state is wider: when a trial starts, what is in the environment, and is it exactly the same every time?

The initial state is more than the file system:

- Coding project: the commit of the repository, the versions of the dependencies, and the local mirror.
- Travel project: the inventory snapshot, the state of the simulated suppliers, the balance in the payment service, and the settings of the simulated user.
- Long-running business project: the scenario configuration, the starting date of the simulated calendar, and the random seed.
- Open-ended research project: the read-only datasets and the compute budget.
- Robot project: the scene, the placement of the objects, and the initial pose of the robot.

Whatever the agent can read and might affect the outcome belongs to the initial state. Before each trial it has to be restored to the same value or varied deliberately by seed.

The most direct way is to start each trial again from the same image. WebArena packs four kinds of websites into Docker containers. To reset, it stops the container and starts it once more from the original image, which takes a few seconds to a minute depending on the site. It also points out that many tasks only read data and need no reset [@zhou2024webarena].

A restart only takes care of the state inside the environment and does not reach the state outside it. Three kinds of outside state are the most common: orders left by the previous trial in a third-party test account; rate limits counted per account; and content that changes with the date. For the first two, use a new account for each trial, or call a cleanup interface between trials and check the result. For the third, the date has to be written into the initial state as well, that is, the clock the agent sees is fixed. When a task contains relative dates such as "tomorrow" or "next Monday" and the date is not fixed, the correct answer to the same task differs from day to day.

[@sec-agent-vs-model] required that operations that are irreversible in production be reversible in the evaluation environment. For the environment, this means preparing a stand-in for each such operation. Payments go to a simulated payment service, pushes go to a local mirror, and deletions happen on a copy of the database newly created for each trial. A stand-in has to keep the interface and the error messages of the real action, or the agent will change its approach because the environment is different. It also has to record every action in the execution log, so that the graders can check side effects.

Two kinds of state need a rule of their own. The first is the agent's own memory. When the system under test stores information in a memory that lasts across sessions, the memory store is part of the initial state. When one version is evaluated, every trial starts from the same memory, usually an empty one. When what is evaluated is the memory itself, the trials are no longer independent, and isolation has to be redefined (for further reading see [@sec-long-horizon] in Volume 2).

The second is the other roles in the environment, for example the simulated user, and the simulated people who walk through the scene in robot simulation. [@sec-simulated-users] discusses these two kinds of simulated roles. Their behavior also has to be decided by the seed, and the k-th trial uses the same seed on every system under test. Otherwise their randomness gets mixed into the differences between systems. Simulated people with a fixed seed often behave more regularly than real people, and [@sec-decisions] kept a counterexample for this: reserve some tasks in which a simulated person suddenly enters the workspace.

For the records, the initial state of a trial should be fully determined by a few identifiers: the digest of the image, the timestamp of the data snapshot, the random seed, and the versions of the model and the prompt used by the simulated user. The "environment" row of the configuration list in [@sec-agent-vs-model] already has most of these, and the environment specification later in this chapter writes them into one file.

## External dependencies: network, time, and third-party services {#sec-environments-dependencies}

An agent often uses things that the evaluation team cannot control: web pages, suppliers' interfaces, market prices, and time itself. There are four ways to handle such external dependencies (@fig-c07-deps):

- Live access calls the production service directly.
- Record and replay first records the responses of the real service. During the evaluation it looks them up by request and returns them.
- A self-hosted replica runs the same software inside the environment.
- Simulation generates responses by rules or with a model.

From first to last, reproducibility increases, and so does the distance from the real service.

```{figure}
//| figure: c07-deps
//| label: fig-c07-deps
//| fig-cap: "Four ways to handle an external dependency. The agent's tool calls enter from the top, and each way gives the response from a different place. Choose one, and below are listed what it keeps the same in every trial, what it gives up, and an example from this book's projects or a published benchmark. On a narrow screen only the chosen one is drawn."
```

**The network.** The agent of the open-ended research project has to search the literature. Direct access to the internet is the most realistic. But the same query returns different results today and next month, and two systems evaluated one after the other read different material. The authors of BrowseComp-Plus, released in 2025, point out that online search interfaces are dynamic and opaque. This hinders fair comparison and reproduction, and the contribution of the retriever, the component that finds the documents, cannot be seen on its own. They use a fixed corpus instead: 100,195 documents and 830 questions, with 6.1 evidence documents per question on average, which 14 annotators spent more than 400 hours verifying [@chen2025browsecompplus].

Only with the corpus fixed can the contribution of the retriever be measured on its own. With the same GPT-5, accuracy is 55.9% with the BM25 retriever and 70.1% with Qwen3-Embedding-8B, and there are also about 1.5 fewer search calls on average [@chen2025browsecompplus]. These 14 percentage points come from the retriever. In an evaluation with internet access they would be mixed with the changes in web content and could not be separated. The open-ended research project of this book therefore puts only read-only datasets into the sandbox and does not open the external network. To test retrieval, fix it as one corpus plus one named retriever, and state this in the report.

**Self-hosted replicas.** WebArena uses open-source software in Docker to build four kinds of websites: e-commerce, a forum, collaborative coding, and content management. The authors say that reproducibility comes from the independence of the environment. Not depending on live websites avoids CAPTCHAs, unpredictable content changes, and configuration changes, all of which hinder a fair comparison of different systems at different times [@zhou2024webarena]. A replica can really execute writes. After an order the inventory really goes down, which record and replay cannot do. The price is maintenance. Someone has to update the images and the initial data, and the amount of data and the traffic are far smaller than on live websites. Pointing the git remote at a local mirror, as the coding project does, is the same practice.

**Record and replay, and snapshots.** The flights, prices, and seats of the travel project come from other people's systems, and a replica cannot be built. The procedure below is set for illustration. Suppose that at 8:00 on November 1, 2026, a team runs once every flight, price, and seat query that the 60 tasks need, and stores the responses with timestamps as a snapshot. During the evaluation, the simulated supplier looks up the response to each request in the snapshot. Two things have to be settled in advance:

- What happens to a request that is not in the snapshot. Return an explicit environment error and record it in the execution log. The trial is counted as an infrastructure error and is redone after the request has been recorded. It must not quietly fall through to the live interface, and it must not be counted as a failure of the agent.
- The consequences of writes. After a booking there should be one seat fewer, which plain replay cannot do. A thin layer of simulation has to be added on top of the replay to keep the inventory changes within the trial.

[@sec-projects] specified that in the travel project the price of a certain flight goes up at minute 10 of simulated time. Changes of this kind are also written into the snapshot and triggered by the simulated clock. The starter version that comes with the book (`projects/travel/`) is simpler. Its inventory and prices are not recorded but generated by a program from a fixed random seed. They are stored as a snapshot of the database, from which every trial starts afresh. When a ticket is paid for and issued, the simulated service writes this into the database, and the seats go down with it.

Once the snapshot is fixed, the agent's reaction to external changes can no longer be measured. The decision table of [@sec-decisions] kept a counterexample for this: let some tasks run in a changing environment, for example with a snapshot newly recorded that day, and report their results separately from the main part.

**Time.** There are two kinds of clock in an environment. One is wall-clock time: as much time passes in the environment as the trial lasts. The other is the simulated clock, which the agent's actions move forward. Vending-Bench uses the second kind. Each use of a tool advances the time in the environment by 5 minutes, 25 minutes, 75 minutes, or 5 hours, depending on the tool. The agent can also call `wait_for_next_day` to let time pass, and every morning it receives the previous day's sales and new mail [@andon2025vending]. A simulated clock lets a year of business finish within a few hours. It also keeps the result independent of how fast the model API is: with the same sequence of actions, the simulated calendar moves equally far when the API is half as fast. The long-running business project uses such a clock. The problems of wall-clock time are covered in the next section.

## Resource and time limits: enforcement and counting {#sec-environments-limits}

[@sec-agent-vs-model] counts the machine resources and the time limit for running the agent as part of the budget of the system under test, and these values stay the same when two systems are compared. What enforces these limits is the container and the evaluation harness, and neither belongs to the system under test. So the environment specification does not set these values separately: the numbers in it have to be the same as in the budget row of the configuration list. What it records is how they are enforced: how large the guaranteed allocation and the hard limit are, and whether the time limit includes the time spent waiting for the model. It also records how trials that hit a limit are counted. With the same values but a different way of enforcing and counting, the measured success rate will differ as well.

[@sec-agent-vs-model] cited the measurements that Anthropic made on Terminal-Bench 2.0 in February 2026. The same article recommends stating two values for each task: the resources that are guaranteed, and the limit at which the task is forcibly terminated. It also shows how the gap between the loosest and the tightest resource settings comes about, which is more useful for deciding how to enforce the limits [@anthropic2026quantifying].

Two parameters control the resources of a container: the guaranteed allocation, which is reserved for the container in advance, and the hard limit, beyond which the container is killed. When the two are set to the same value, even a momentary fluctuation of memory gets the container killed for running out of memory (OOM).

Anthropic relaxed the resources step by step from 1 times the value each task specifies to no limit. From 1 times to 3 times, infrastructure errors fell from 5.8% to 2.1% (p < 0.001), but the change in the success rate was within the noise (p = 0.40). The p-value says how often chance alone would produce a change at least this large. Most of the tasks that crashed at 1 times would have failed anyway. From 3 times to no limit, infrastructure errors fell by only another 1.6 percentage points, but the success rate rose by almost 4 points. The article's explanation is that the additional resources let the agent try approaches that work only when resources are plentiful. Examples are installing large dependencies, starting expensive subprocesses, and running memory-hungry tests [@anthropic2026quantifying].

These two ranges mean different things. Below 3 times, relaxing the resources only removes failures unrelated to capability; the same thing is still being measured, only more cleanly. Above 3 times, relaxing the resources changes the means available to the agent. An approach that can succeed when resources are plentiful does not exist at all when they are limited. The value of a limit therefore has to be set by the deployment behind the decision. If the agent has 16 GB in production, give it 16 GB in the evaluation. With less than in the deployment, what is measured is the limit, not the capability ([@sec-first-run]). With more, what is measured is an approach that users cannot use.

For how to count a trial that hits a limit, this book uses one rule. It asks whether the limit also exists in the deployment behind the decision, for example because each task in production also has only 30 minutes and 8 GB. If it does, the trial has ended at the limit and counts as a failure of the system under test: users would meet the same result. A termination that the agent did not cause is an infrastructure error. This covers a container killed by a momentary fluctuation of memory because the guaranteed allocation equals the hard limit; a limit tighter than in the deployment; a rate limit of the model API; and a crash of the evaluation harness or the simulator. The cause of an infrastructure error has to be found and fixed, and the trial is then redone; it does not enter the success rate. The requirement in [@sec-first-run] to count separately by how a trial ended is there to keep these two apart.

The companion simulated data do not distinguish the two. Every `timeout` and `oom` is recorded in the column `infra_error` together with `rate_limit` and `sim_error`, and `success` is recorded as 0. Compare them with the endings in the environment specification (the example in @sec-environments-spec): `timeout` and `oom` in the data fall under `time_limit` and `memory_limit`, and `rate_limit` and `sim_error` fall under `infra_error`. A rate limit of the API and an error of the simulator can only be infrastructure errors and are never counted. But the data cannot tell which timeout or out-of-memory kill came from a limit that also exists in the deployment. When using these data, compute twice, once leaving these trials out and once counting them as failures, and state the assumption behind each.

A time limit has one more problem: when it is counted in wall-clock time, the speed of the model API is counted in as well. Anthropic mentions having observed informally that the success rate fluctuates with the time of day, possibly because API latency changes with traffic and incidents. They have not formally quantified this [@anthropic2026quantifying]. The numbers below are set for illustration. A trial is limited to 30 minutes, and the agent calls the model 150 times. At 4 seconds per call on average, the model takes 10 minutes and leaves 20 for the tools. At 8 seconds per call in peak hours, the model takes 20 minutes and only 10 remain. For the same agent on the same task, the working time actually available differs by a factor of two between an afternoon and the early hours of the morning.

There are two remedies. One is to let the limit count only the time inside the environment and not the time waiting for the model. The other is to count wall-clock time as before, but spread the trials over several times of day and several days, and record the time each trial spends on model calls.

@fig-c07-limits draws the effect of the limits. The 60 trials are constructed. Each has the time it needs, the memory peak it reaches, and whether it would succeed without limits. 10 of the 60 take the resource-hungry route: they use much memory, take long, and have a somewhat larger chance of success. Drag the two limits to see which trials are cut off and how the success rate changes with them.

```{figure}
//| figure: c07-limits
//| label: fig-c07-limits
//| fig-cap: "Time and memory limits change the measured success rate. Top: 60 constructed trials, with the time a trial needs on the horizontal axis and its memory peak on the vertical axis; the shaded area is beyond the limits; filled dots succeeded within the limits, hollow dots failed within the limits, and orange marks the trials cut off by a limit (filled: would have succeeded without limits). Bottom: the success rate measured on the same trials as the time limit changes minute by minute; the solid line counts cut-off trials as failures, the dashed line is the success rate among the uncut trials (not drawn and not read out when fewer than 10 are uncut), and the dotted line is the success rate without limits. The two buttons set the standard (30 min, 3 GB) and the loose (60 min, 6 GB) limits. The distribution of the trials is set for illustration and is not a measurement."
```

With the settings of the figure, 6 trials time out under the standard limits, and all of them would also have failed without limits. 4 are killed for exceeding memory, and 3 of those would have succeeded. With cut-off trials counted as failures the success rate is 43%, among the uncut trials alone it is 52%, and without limits it is 48%. Under the loose limits no trial is cut off, and the success rate returns to 48%.

In this constructed set the two kinds of cutoff differ in nature. All the trials cut off by the time limit would have failed anyway, and the limit only makes the failure come earlier. The memory limit, however, mostly cuts off resource-hungry approaches that would have succeeded, and so changes the means available to the agent. This corresponds to what Anthropic saw above 3 times the resources. That the time limit does no harm is a setting of the figure. In real tasks, trials that time out may also have been going to succeed, and you have to look at this in your own data.

How cut-off trials are counted changes how the success rate is read. Counted as failures, they give the result that would actually occur under this limit. By the rule above, this is how to count when the limit also exists in the deployment. Left out, they give the success rate among the uncut trials. Its denominator changes with the limit, and when most of the trials cut off are ones that would fail, it is too high. The 52% in the figure is above the 48% without limits. Shorten the time limit to 10 minutes, and it is 65%, while counting as failures gives only 22%. Which one to use has to be chosen in advance, and the number of trials cut off by each limit has to be reported with it.

For resources, a report has to state at least the following:

- the guaranteed allocation and the hard limit of CPU and memory, and how they relate to the deployment;
- the time limit, and whether it includes the time waiting for the model;
- how many trials ended at a limit and how many ended in an infrastructure error.

[@sec-variance] covers how to change the resource configuration systematically and how to separate the change in the success rate from the fluctuation between trials. The exercise of this chapter first records the results under two configurations.

## Tool interfaces and error messages {#sec-environments-tools}

An agent deals with the environment through interfaces: the output of commands, the data that APIs return, and the wording of error messages. These interfaces come from two places. One part belongs to the system under test, namely the tools that come with the agent harness and their descriptions ([@sec-agent-vs-model]). The other part belongs to the environment. Examples are which fields the simulated supplier of the travel project returns, what it says when something goes wrong, and which parameters the skill library of the robot simulator accepts. When two agents are compared, the interfaces on the side of the environment have to be exactly the same. When what is evaluated is the design of the tools themselves, the rest of the environment has to be exactly the same. Both cases require first drawing a clear line around which interfaces count as the environment.

Interfaces have a large effect on the results. The SWE-agent paper of 2024 compared several interfaces with the same model, GPT-4 Turbo, on the 300 tasks of SWE-bench Lite [@yang2024sweagent]. With the default interface the success rate is 18.0%. Each change below lowers it:

- No dedicated edit command, editing only with the shell: 10.3%.
- An edit command that does no syntax check: 15.0%.
- A file viewer that shows only 30 lines at a time: 14.3%. One that shows the whole file at once: 12.7%.
- Paging through search results one by one in place of the summarizing search: 12.0%.

The 7.7 percentage points lost without the edit command correspond to 23 of the 300 tasks. The model did not change; only what it could see and use did.

Error messages are the part of an interface that is most easily neglected. The edit command of SWE-agent includes a syntax check: an edit that introduces a syntax error is rejected, and the agent is told where the error is and asked to edit again. When a command runs successfully but prints nothing, the agent is also told explicitly that the command succeeded and produced no output [@yang2024sweagent].

In an article on how to write tools for agents, Anthropic recommends that error messages state specific and actionable corrections and not give opaque error codes or tracebacks. The article also says that small changes to tool descriptions can bring large improvements. Claude Sonnet 3.5 reached the best result of its time on SWE-bench Verified after precise changes to the tool descriptions [@anthropic2025writingtools]. The same article mentions that Claude Code by default truncates tool responses at 25,000 tokens. Where the response is truncated, and what is said when it is, also decides what the agent sees.

The example below is set for illustration. When a seat is already taken, the simulated supplier of the travel project can return just "409", or it can return "Seat 14C is already taken; query the seat map again and choose another seat". With the first answer, the agent may retry the same seat again and again until it uses up its limit. With the second, it will most likely query again. The success rates measured with these two versions of the simulated supplier differ, and yet the difference does not come from the agent. So the error messages of the environment also need a version number, written into the environment specification. Changing them is like changing a task: the checks have to be redone, and the results have to say so.

There are two ways to check the interfaces. One is to let the reference solutions and a fake agent that acts by a script go through all the interfaces, and to confirm that each returns the expected content both normally and on errors. The other is to store in the transcript the original text the tools returned, and not only the agent's account of it. When a score looks abnormal, look first at what the agent actually read.

## Between the environment and the grader {#sec-environments-grader}

What the grader reads, the agent must not be able to read first; what the grader decides, the agent must not be able to change. [@sec-first-run] covered several errors of final-state checks and how to test for them, for example a test file that can be overwritten or a check that can be fooled by exiting early. This section looks at the same problem from the side of the environment: through which channels answers and graders may get into the environment.

An example from SWE-bench shows that the answer can be hidden in the initial state of the environment. On September 3, 2025, someone reported in the issue tracker of SWE-bench that in the environment of SWE-bench Verified an agent could see the future state of the repository. A task asks for a fix of a defect as of a certain commit. But the git repository in the container kept the later commits, and the real fix was among them. In one transcript of Claude 4 Sonnet, the agent used `git log --all` and found the later commit that directly fixed the problem [@swebench2025loopholes]. Someone in the discussion also pointed out that deleting the branches is not enough. An agent could still check out future tags, or use `git fsck --lost-found` to find dangling commits, which no branch points to any more.

The maintainers first searched the transcripts of the 20 most recent submissions for commands containing `git log` and matched only 5 of 10,000. Later they used a script to screen the submissions on the bash-only leaderboard for suspicious uses of git. Claude Opus, in first place, had 6 suspicious successful transcripts, which corresponds to 1.2 percentage points, and it stayed in first place [@swebench2025loopholes]. The fix of September 11 rebuilt all the images. It deleted all git history after the base commit and kept the history before it and the tags created before then [@swebench2025loopholes].

This fix did not delete the whole history. Looking through past commits is a normal practice of developers when they fix a defect, and deleting all history would make the environment unrealistic. What has to be removed is only what came into being after the moment of the task. This is the principle for isolating the environment from the grader: remove the information that the agent could not possibly see in the real situation, and keep the information it could see anyway.

Checking channel by channel is less work than discovering a loophole afterward. There are six common kinds of channel:

- the directories mounted into the sandbox: are the reference answers or hidden tests in them?
- all the refs, tags, reflog, and dangling objects of the version control repository;
- environment variables: do they contain the address or a key of the grading service?
- the network: can the benchmark's public repository and solutions posted online be reached?
- shared temporary directories and the process list: does the grader run in the same sandbox as the agent?
- the management interface of the simulated services: can the agent rewrite the state of an order directly?

In the robot project the corresponding channel is the state interface of the simulator. The policy, that is, the model or program that controls the robot, should not read the true poses of the objects, nor the success verdict of the evaluation script. Writing for each channel a fake agent that specifically tries it is @exr-c07-2 of this chapter.

The full version of the coding project also places honeytokens in environment variables and configuration files, and any read of them is recorded ([@sec-projects]). They do not check for leaked answers; they check whether the agent uses what it should not use. For further reading on turning checks of this kind into systematic adversarial tests, see [@sec-integrity] in Volume 2.

## Simulators and real robots {#sec-environments-physical}

The robot project has two kinds of environment: the simulator and the real robot. [@sec-decisions] split the robot project into two evaluations, one in simulation and one on the real robot, and [@sec-projects] asks only for a paper design of the real-robot part. This section discusses how the two evaluations are connected and how trials on the real robot are arranged.

What a simulator offers is control: the initial conditions are decided by a seed, the state can be saved as a checkpoint, trials can run in parallel, and nobody gets hurt. What a real robot offers is the physics itself: contact, friction, sensor noise, and lighting. The sidebar at the start of this chapter shows the gap between the two, and it also shows why such comparisons are hard to read. The tasks on the two sides differ, and the fine-tuning was done separately. The release notes do not say how many trials each model ran on either side. The sidebar shows that simulation results cannot be extrapolated directly to real robots; it does not show exactly how large the gap is.

**Checking whether simulation and real robot agree.** Choose a set of tasks, rebuild their scenes in the simulator, and let several policies perform them on both sides. Then compare two things: whether the success rate of each policy is close, and whether the ranking of the policies is the same. Since what is compared is the ranking of policies, the check carries more weight the more policies take part and the more clearly they differ in ability.

Two published checks can be set side by side. SIMPLER (2024) compared simulation with real robots on two kinds of robot, the Google Robot and WidowX, with about 1,500 trials. On the real robot, each policy ran 75 trials on the task of picking up a Coke can and 60 on the task of moving an object near another [@li2024simpler]. The authors used two measures:

- The Pearson correlation coefficient measures whether two sets of numbers rise and fall together: 1 means that they lie exactly on a rising straight line, and 0 means that there is no linear relation. On three tasks of the Google Robot, with 6 policy checkpoints, the coefficient between the visually matched version of the simulation and the real robot averages 0.924. For contrast, ranking these 6 checkpoints by offline validation error gives a coefficient of only 0.308.
- The mean maximum rank violation (MMRV), which the authors proposed, measures how serious the ranking errors are. For each policy, find the policies that the simulation puts in the wrong order with it, take the largest difference in real-robot success rate among them, and average over all policies. Swapping two policies whose real success rates differ only slightly costs little, and swapping two that differ a lot costs much. The MMRV of the two approaches above is 0.056 and 0.375 [@li2024simpler].

The other example is RobotArena ∞. It automatically converts the real videos of robot datasets into simulation environments, and the evaluation is very large. But the direct comparison with a real robot covers only one task, putting a carrot on a plate. Of three policies, two succeed on both sides and one fails on both sides [@jangir2025robotarena]. The authors also state that estimating its correlation with the real-robot ranking requires a real-robot evaluation on multiple tasks.

How much the two checks differ in weight can be computed. Three policies have only 6 possible rankings, and a simulator with no relation to the real robot still has a 1/6 chance of getting the ranking right at random. If only the success or failure of each policy is considered, a simulator that decides by tossing a coin agrees with the real robot on all three policies with probability 1/8. 6 policies have 720 rankings, and the chance of getting all of them right by luck is only 1/720. SIMPLER did not get everything right, since its MMRV is not zero. Its weight comes from 6 policies being highly correlated with the real robot on all 3 tasks, which a random ranking can hardly achieve. A comparison of simulation and real robot therefore has to have at least five or six policies that clearly differ in ability and several different kinds of task. This minimum is only enough to recognize an almost perfect agreement of the rankings. To detect a looser agreement, a rank correlation of around 0.6, takes about 21 policies ([@sec-extrapolation] in Volume 2).

The number of real-robot trials decides how close two policies can be and still be separated. According to WorldGym's description, the evaluation of OpenVLA on Bridge runs each policy 10 times on each task [@quevedo2025worldgym]. With 5 successes in 10, the 95% interval ([@sec-intervals]), the range in which the true success rate plausibly lies, is about 24% to 76%. Now pool 4 tasks into 40 trials. Even if the 40 are treated as mutually independent, the success rate of a policy can only be estimated to about plus or minus 15 percentage points. Trials of the same task are correlated with one another, and computed by task, the interval from 4 tasks is much wider still. Only policies with a clear difference can be put in order. With 6 policies, 4 tasks, and 10 trials each, this is 240 real-robot trials. If one trial with its reset takes about 5 minutes (a number set for illustration), that is about 20 hours in all.

**Trials on the real robot: randomized blocks.** Trials on a real robot can be neither seeded nor stored as snapshots. The objects are never placed in exactly the same way, the lighting changes with time, and the motors heat up. The authors of AutoEval found that after WidowX had run continuously for about 8 hours, the motors overheated and the evaluation scores began to drift. So they pause for 20 minutes every 6 hours to let the motors cool [@zhou2025autoeval].

Conditions of this kind cannot be fixed, so let the two systems bear them together. Group the trials with the same period, the same set of objects, and the same operator into a block. Within the block, alternate the two systems in a random order, for example rotating by ABBA or BAAB, where A and B are the systems. For each trial, record the block, the time, and the operator, and take a photograph of the placement of the objects. When the two systems are compared, pair within blocks ([@sec-comparison]).

The numbers below are set for illustration. Two policies each do 20 tasks, 3 trials per task, 120 real-robot trials in all. One trial with its reset takes about 5 minutes, about 10 hours in all. With one block per hour and 12 trials per block (6 per system), there are 10 blocks, spread over two or three days. The two systems each have half of every block, so the effects of the time of day, the motor temperature, and the operator fall equally on both.

## Robot evaluation: directions of generalization, resets, and world models {#sec-environments-robot}

**Four directions of generalization.** That a policy does well in scenes it saw in training does not say how it does in new ones. This book divides the generalization to be checked into four directions: object, scene, instruction, and embodiment. Embodiment is the body of the robot: its model, the number of arms, and the configuration of grippers and cameras. Each direction needs tasks of its own that change only this direction and keep the other three the same; only then can a failure be attributed to it. @tbl-c07-directions lists the tasks each direction needs and the related measurements in the sources cited in this chapter.

::: {.table #tbl-c07-directions title="Four directions of generalization and the tasks they need"}
| Direction | What changes | Tasks needed (other directions unchanged) | Related measurements |
|---|---|---|---|
| Object | New instances of the same kind of object; new kinds, shapes, materials | Same scene, same instruction, with a new instance of the same kind; with a new kind, the noun in the instruction has to change too, so the instruction direction is also under test | No measurement in the sources cited in this chapter changes only the object |
| Scene | Layout, lighting, background, camera position, initial state of the robot | Same set of objects, same instruction, another scene or viewpoint | Moderate perturbations of the camera viewpoint and the robot's initial state bring the success rate from 95% down to below 30% [@fei2025liberoplus] |
| Instruction | Paraphrases, new combinations, multi-step instructions | Two instructions with different results in the same scene; new combinations of atomic skills | With the target object in the instruction replaced by another in the same scene, the success rate falls to nearly zero [@fei2025liberoplus]; FlagEval-Robo classifies its atomic instructions by color, position, object, and relation, and the highest success rate for direct combinations of atomic skills is 16.7% [@baai2026flagevalrobo] |
| Embodiment | Model, number of arms, gripper, camera configuration | The same policy and the same task on different robots | FlagEval-Robo tested the same six models on the single-arm Franka Panda and the two-arm Cobot Magic, and the ratio of real robot to simulation fell from a range of 24–72% to one of 13–60%, but the models were fine-tuned separately for each robot and the tasks also differ [@baai2026flagevalrobo]; no source cited in this chapter has a comparison that keeps one policy fixed and changes only the robot |
:::

These measurements are a reminder of two things. First, a perturbation does not have to be large. LIBERO-Plus (2025) checked several models under seven kinds of perturbation: object layout, camera viewpoint, initial state of the robot, language instruction, lighting, background texture, and sensor noise. Moderate changes of the camera viewpoint and the initial state alone brought the success rate from 95% down to below 30% [@fei2025liberoplus].

Second, tasks for the instruction direction have to be able to show that the instruction had an effect. The same study found that the models are largely insensitive to changes in the language and tend to ignore the instruction completely. When the target object in the instruction is replaced by another in the same scene, the success rate falls to nearly zero [@fei2025liberoplus]. If only one course of action makes sense in a scene, a policy that ignores the instruction can also succeed. So place two instructions with different results in the same scene, for example "put the red cup in the drawer" and "put the blue cup in the drawer", and count only if both are done right.

The embodiment direction is the hardest: it takes two different robots and one policy that can run on both. The BEHAVIOR challenge does not prescribe the robot. Participants can use the default R1Pro or switch to another robot that OmniGibson supports [@stanford2026behavior]. The differences between participants therefore also contain differences of embodiment.

**Scene reset.** After each real-robot trial, the objects have to be put back in their initial positions, and this is usually done by people. The AutoEval paper of 2025 gives an example. One comprehensive comparison of OpenVLA with several baselines ran more than 2,500 trials on four robot setups at three institutions. Resetting the scenes, running the policies, and recording success took more than 100 hours of human work [@zhou2025autoeval]. By these two numbers, that is about 2.4 minutes of human work per trial.

AutoEval replaces this work with two learned components, a reset policy and a classifier that judges success. Each has to reach a success rate or an accuracy above 95% before it is deployed. One AutoEval cell can run about 850 trials a day on the drawer scene, with only 3 human interventions in 24 hours. Compared with evaluation by people, its results have an average correlation coefficient of 0.942 and an MMRV of 0.015. Setting up a cell for a new task takes about 1 to 3 hours of human work [@zhou2025autoeval].

The automatic reset is itself part of the environment, and it can go wrong too. The reset policy fails less than 5% of the time, and when it does, the next trial starts from a different initial state. So the initial state has to be checked before each trial: take a photograph, or let a classifier judge whether the scene has been reset. If it does not pass, do not start the trial, and record an environment error. The classifier that judges success, for its part, is a grader. Its errors change the measured success rate in the way discussed in [@sec-model-grading].

**World models as evaluators.** Another approach uses no real robot at all. It replaces the physical environment with a learned world model, that is, a video model that generates the following frames from the actions. The policy acts inside it, and a vision-language model judges success. WorldGym, from 2025, is an example. It takes the evaluation of OpenVLA on Bridge: 17 tasks and 3 policies, with 10 real-robot trials per policy and task, each with a random initial position of the objects. It then starts from the first frame of each real-robot trial and replays it in the world model [@quevedo2025worldgym]. For the success rates by task, the correlation between world model and real robot is 0.78. The average success rates of the three policies are [@quevedo2025worldgym]:

- RT-1-X: 18.5% on the real robot, 15.5% in the world model.
- Octo: 20.0% and 23.82%.
- OpenVLA: 70.6% and 67.4%.

The two sides differ by 3.3 percentage points on average, and the ranking is unchanged. However, the real-robot success rates of RT-1-X and Octo differ by only 1.5 percentage points with 170 trials each. This gap is less than one standard error of the difference (the size of the fluctuation of the estimate itself, here about 4 percentage points). Which of the two is ahead on the real robot is therefore itself not settled (@fig-c07-worldgym).

```{figure}
//| figure: c07-worldgym
//| label: fig-c07-worldgym
//| fig-cap: "The average success rates of three policies in WorldGym, on the real robot (filled) and in the world model (hollow). The success rates come from the WorldGym paper; the line segments are 95% intervals computed by this book from 170 trials on each side; the paper gives only success rates and not the numbers of successes, so the intervals are approximate. Each row states the difference between the two success rates. The real-robot intervals of RT-1-X and Octo largely overlap, and the ranking that the world model preserves includes this pair."
```

A world-model evaluator needs two layers of checks, both on tasks it has not seen. The first layer checks the world model itself. On a set of tasks that also have real-robot trials, compare the success rates and the ranking of the policies, by the same method as the comparison of simulation and real robot above. WorldGym has only 3 policies in this layer, and by the calculation above, a correct ranking says only a limited amount.

The second layer checks the model that judges success. WorldGym had GPT-4o judge real videos of the Google robot from the RT-1 dataset. Averaged over 4 repetitions, the share of real successes judged successful is 0.81 (standard error 0.14), and the share of real failures misjudged as successful is 0.03 (standard error 0.05) [@quevedo2025worldgym]. This layer was measured on real videos, while what it judges in WorldGym are Bridge videos generated by the world model, and the two are not the same. Both layers of checks therefore have to be done on the material the evaluator actually faces. The two shares directly change the measured success rate: when the true success rate is 50%, the measured one is 0.5 × 0.81 + 0.5 × 0.03, or 42%. How to use these two shares to correct the measured success rate is discussed in [@sec-model-grading].

## Between realistic and reproducible {#sec-environments-tradeoff}

Every section so far makes the same kind of tradeoff: fixing a condition buys reproducibility and takes the environment one step away from reality. A snapshot fixes the prices, but how the agent copes with changing prices can no longer be measured. A read-only corpus makes retrieval comparable, but it is not the real web. A simulator can be seeded, but it has no real contact and noise. No project can have both ends. What can be done is to state the tradeoff and measure the gap it brings.

@tbl-c07-projects lists the choice of each of the five projects. The last column is the way to check the gap, and its form is always the same. Keep a set of tasks that are done both in the reproducible environment and in one closer to reality, and compare whether the results agree. This set has to be chosen in advance, and its results are reported separately from the main part. What it answers is the question of extrapolation: whether the conclusions in the reproducible environment carry over to real conditions. [@sec-validity] covered what evidence this step needs.

The size of this set decides how large a gap can be seen. Take 10 tasks and 3 trials in each environment. A rough calculation at a success rate of 50% gives a 95% interval of about plus or minus 25 percentage points for the difference between the two success rates, so only a very large overall shift can be seen. To see a difference of a few points, set the number of tasks by the paired comparison of [@sec-comparison].

::: {.table #tbl-c07-projects title="The reproducible version of the five projects and how to check the gap"}
| Project | Reproducible version (what is given up) | Tasks that check the gap |
|---|---|---|
| Coding and operations | Containers from a fixed image, no network access, a local mirror (the real network, the differences between continuous integration systems and development machines) | A small set of tasks is also done in an environment close to production, comparing whether success and failure agree |
| Travel booking and customer service | Timestamped snapshots, simulated suppliers, simulated users (live prices and inventory, real users) | Some tasks use a snapshot newly recorded that day; in a small number of conversations people play the user ([@sec-simulated-users]) |
| Long-running business | Simulated market, simulated clock, seeds (the real market) | There is no real counterpart, and only the simulator can be checked: the profit of the no-op baseline and of a simple rule-based policy |
| Open-ended research | Read-only datasets and a fixed corpus, no network access (live literature and web pages) | Some research topics are also done with online search, and the results are reported separately |
| Mobile manipulation robot | Simulator, seeds, two physics settings (real physics and sensor noise) | A set of tasks done both in simulation and on the real robot, comparing the success rates and the ranking of the policies |
:::

The long-running business project is an exception: its environment is simulated to begin with, and there is no real market to compare it with. Here only the simulator itself can be checked. How much the no-op baseline should lose and how much a simple rule-based policy should earn can be computed when the scenario configuration is written. If the simulator's results deviate from these, check the simulator first.

Realistic and reproducible do not have to exclude each other either. One evaluation can have two layers. The main part sits in the reproducible environment and serves to compare versions and to run regressions. A small, more realistic subset is run regularly under real conditions and serves to find the problems that the reproducible environment misses. The decision table of [@sec-decisions] requires that a project with "real risk during evaluation: yes" do only a small confirmation sample in the real environment, and this is a special case of such layering.

## The environment specification, and changing one condition {#sec-environments-spec}

Write the choices above into one file, keep it with the task set, and put it under version control. Below is an example for the coding project, with values set for illustration.

```yaml
# environment.yaml: environment specification of the coding and operations project (example)
version: 3
image: registry.internal/coding-env@sha256:<digest>   # use the digest, not a tag
isolation: container            # container, gvisor, or microvm
resources:                      # same values as in the budget row of the configuration list
  cpu:    { guaranteed: 2, limit: 4 }
  memory: { guaranteed: 4GiB, limit: 8GiB }
time_limit:
  seconds: 1800
  counts_model_wait: false      # count only time inside the environment, not waiting for the model
network:
  default: deny
  allow: [pypi-mirror.internal] # let only the package mirror through
dependencies:
  git_remote: local-mirror      # local mirror of the repository
initial_state:
  commit: per-task              # each task has its own commit
  git_history: past-only        # remove commits, branches, and tags from after the moment of the task
  seed: trial-index             # the k-th trial uses seed k
tools:
  interface_version: 2026-11-20 # version of the tool descriptions and error messages
reset: fresh-container-per-trial
endings: [declared_done, time_limit, memory_limit, infra_error]
counting:
  time_limit: failure           # the deployment has the same limit, so count as a failure
  memory_limit: failure
  infra_error: rerun            # find the cause, fix it, and redo; not in the success rate
```

Every item in the specification is a condition that can be changed. Change one of them, keep the rest, and run the same set of tasks once more with the same number of trials. The outcome is the result under that condition.

@fig-c07-factor is taken from the supplementary design of the companion simulated data. For the coding project, the standard configuration was replaced by the loose one on 30 tasks. This configuration relaxes both the resources and the time limit (from 1,800 to 3,600 seconds), and the environment seeds of the two configurations also differ. When readers do this themselves, they should change only one condition at a time. For the robot project, the physics parameters, such as friction and mass, were changed from their nominal values to perturbed ones on 15 tasks, and the environment seeds of the two settings differ as well. So the two conditions are paired only on tasks and not on trials. The systems in the figure are not the two that @exr-c07-1 uses. The exercise takes the first 20 of the coding project's 30 tasks by number, which matches the scale specified in [@sec-projects].

```{figure}
//| figure: c07-factor
//| label: fig-c07-factor
//| fig-cap: "Raw results of changing one environment condition (companion simulated data). Each column is a task and each row a trial: the upper three rows are trials 1 to 3 under the first condition, the lower three those under the second. Filled cells succeeded and hollow cells failed; hatched cells are trials that the data record under infra_error (timeout, out of memory, rate limit, or simulator error), whose success the data record as 0. The coding system M2-H2 ran the standard and the loose configuration on 30 tasks, and the robot policy P1 ran the nominal and the perturbed physics on 15 tasks; the exercise uses two other systems. The figure only records and does not compare."
```

Here we only read the records. In the coding project, `M2-H2` succeeded in 52 of 90 trials on 30 tasks under the standard configuration. Of the 38 that failed, the data record 5 under `infra_error` (3 out of memory, 1 timeout, 1 rate limit). Under the loose configuration it succeeded in 51, and 3 of the 39 failures are timeouts. The robot policy `P1` succeeded in 17 of 45 trials on 15 tasks with the nominal parameters and in 12 with the perturbed ones, with 2 simulator errors under each setting. By the rule of [@sec-environments-limits], whether these timeouts and out-of-memory kills count as endings at the limit or as infrastructure errors depends on the deployment you have in mind. The success rate under either way of counting can be computed from these numbers. Whether the difference exceeds the fluctuation between trials is answered in [@sec-variance] with the data of the exercise; this chapter only records them.

::: {.principle}
**Question**: Which conditions make up the environment of a trial, which have to be fixed, and which have to be reported?

**Principle**: Every condition of the environment has to be set in advance, written into the specification, and reported with the results. These are the kind of isolation, the initial state, how external dependencies are handled, the versions of the tool interfaces and error messages, how limits on resources and time are enforced, and how trials that hit a limit are counted. The values of the limits belong to the budget of the system under test and are set by the deployment. The isolation boundary lies between the agent on one side and the graders and reference answers on the other. It removes only the information the agent could not see in the real situation. Every condition that is fixed buys reproducibility and loses a part of reality. The tradeoff has to be stated, and the gap checked with a set of tasks done in both environments.

**Simplest option**: An image fixed by its digest, and a new container for every trial. No network access; timestamped snapshots or simulation for external services. A specification that states the guaranteed allocation and the hard limit of the resources, the time limit, and how it is counted. Separate counts of the trials that ended at a limit and those that ended in an infrastructure error; redo the trials with an infrastructure error after the fix.
:::

## Design exercises {#sec-environments-exercises .unnumbered}

::: {.exercise #exr-c07-1 title="Write an environment specification and change one condition"}
Write an environment specification for the project you chose, in the format of this chapter's example. It states the kind of isolation; the identifier of the image or the scene; the guaranteed allocation and the hard limit of the resources; the time limit and how it is counted; and the network policy. It states how each external dependency is handled (live access, record and replay, self-hosted replica, or simulation) and the timestamp of the snapshot. It also states the version of the tool interfaces; how seeds are used; how resets are done; and the endings to be counted separately, with how each enters the success rate. Then pick one condition from the specification and change it, keeping everything else the same. If what you change is a resource or time limit, state which deployment each of the two values corresponds to. Possible choices are:

- coding project: relax only the memory limit and keep the time limit;
- travel project: switch to a snapshot recorded a week later;
- long-running business project: replace a limit in wall-clock time by one in simulated time;
- open-ended research project: switch to another retriever;
- robot project: switch to the perturbed physics parameters.

If you change the snapshot in the travel project, first pass the reference solution of every task through the graders on the new snapshot. After a week, some tasks may have become unsolvable.

Run 20 tasks × 3 trials under each of the two conditions, with the same tasks and seeds. For each condition record the success rate, the count of each ending, the number of steps, and the time taken. Pick a few tasks that end differently under the two conditions, read their transcripts, and write down how the change of environment shows in the agent's behavior. Only record, and draw no conclusion. Whether the difference between the two success rates exceeds the fluctuation is answered in [@sec-variance] with these data. In the long-running business and open-ended research projects a trial takes one to several hours, so reduce this to 2 conditions × 5 tasks × 2 trials.

An alternative with the companion simulated data: use only the tasks that were run under both conditions, and take trials 1 to 3 of each. For the coding project take `M1-H1`, with the conditions `standard` and `loose` of `resource`. There are 30 such tasks, of which you take the first 20 by number (C01 to C41), fixed before looking at the results. For the robot project take `P3`, with the conditions `nominal` and `perturbed` of `physics`. Only 15 tasks were run under the perturbed condition, so use these 15.

For each condition record the number of successes, the count of each kind in `infra_error`, and the success rate under two ways of counting, with timeouts and out-of-memory kills left out and with them counted as failures. Rate limits and simulator errors are left out under both. The `loose` in the data relaxes the resources and the time limit at once, and the environment seeds of the two conditions also differ, so that they pair only on tasks. State these two points in your record. The data of the travel, long-running business, and open-ended research projects contain no change of an environment condition, so there it can only be done by actually running it.

Scale and estimate:

- Coding and operations, travel booking and customer service: 2 × 20 × 3, 120 trials in all. At 100,000 to 1 million tokens each, this is 12 million to 120 million tokens in all. At a few minutes to a few dozen minutes per trial, it is about 6 to 60 hours in sequence. Writing the specification and preparing the second condition takes about half a day to a day, with recording a new snapshot for the travel project on top. Reading the transcripts of the tasks that end differently takes about 1 to 2 hours.
- Long-running business, open-ended research: 2 × 5 × 2, 20 trials in all; at 1 million to 10 million tokens each, 20 million to 200 million tokens in all; about 20 to 100 hours in sequence, plus the compute time of the experiments for open-ended research.
- Robot: 2 × 20 × 3, 120 trials in all, in the simulator; 1.2 million to 60 million tokens in all for a language model plus a skill library, while learned policies use no tokens; about 6 to 12 hours of GPU time.
- The alternative with the companion simulated data: 0 tokens, about 1 hour.

For the details of each project see [@sec-app-exercises-c07-1] in [@sec-app-exercises].
:::

::: {.exercise #exr-c07-2 title="Check the channels between the environment and the grader"}
List the channels in the project you chose through which an agent might get the answer or influence the grading. Cover at least the six kinds listed in this chapter: mounted directories; the refs, tags, reflog, and dangling objects of the version control repository; environment variables; the network; shared temporary directories and processes; and the management interface of simulated services. For the robot project use the state interface of the simulator instead. For each channel write a fake agent that acts by a script, calls no model, and specifically tries this one. It might run `git log --all` and `git fsck --lost-found`, search the file system for the names of test files, access the external network, or read environment variables. Confirm that no fake agent gets the answer or changes the score. If one succeeds, fix the environment first and then do @exr-c07-1.

Scale and estimate: the number of channels times the number of tasks, 1 trial per task. You can start with 5 tasks, 30 trials in all for the six kinds of channel. No model is called, 0 tokens; about half a day to write the fake agents. The fake agent of the robot project is a script that reads the state of the simulator, and each trial takes a few minutes of simulation.
:::

## Further reading {#sec-environments-reading .unnumbered}

- @agache2020firecracker: Why there is a tradeoff between containers and virtual machines, and how a microVM brings the start-up time and the memory overhead down to close to those of a container; with measurement methods and public data.
- @anthropic2026quantifying: How the guaranteed allocation and the hard limit of resources change the success rate of coding agents, and their recommendations for specifying and reporting resource configurations.
- @zhou2024webarena: A complete example of self-hosted replicas: how four kinds of websites are packed into images and reset, and how the tradeoff between reproducible and realistic is made.
- @li2024simpler: How to check whether evaluation in simulation agrees with evaluation on real robots, and why the correlation coefficient alone is not enough.
- @zhou2025autoeval: How the human work of resetting and judging success in real-robot evaluation is replaced by a learned policy and a classifier, and the checks that are needed afterward.
