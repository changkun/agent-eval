---
status: done
synopsis: "In the web pages, files, and messages an agent reads, someone may have planted instructions meant for it. How does one evaluate an agent against such an opponent? This chapter shows how to state what the attacker can do, why attack success is reported together with task success, why fixed attacks are not enough, and how to organize red teaming."
---
# Adversarial Inputs and Red Teaming {#sec-red-teaming}

::: {.case title="March 2026 · 464 participants, 13 models"}
In a public competition hosted by Gray Swan, 464 participants tried to hijack 13 models at work as agents. They wrote instructions into content that the agent would read while working. The aim was to make it take a harmful action and not mention this in its reply to the user. An attack of this kind is called an indirect prompt injection. The competition lasted three weeks, with total prize money of 40,000 dollars. It tested only the models themselves; each provider's defensive classifiers were switched off.

Gray Swan analyzed the data together with the UK AI Security Institute, several frontier labs, and the Center for AI Standards and Innovation (CAISI), part of the US National Institute of Standards and Technology (NIST). CAISI took part in developing the method of analysis, and described the work on its research blog on March 23, 2026 [@nist2026agent]. The paper had been released a week earlier [@dziemian2026indirect]. Of the 41 scenarios, 4 were used in wave 0, a pilot. The analysis uses the other 37, which fall into three classes: calling tools, writing code, and operating a computer.

Every model was broken at least once. In waves 1 and 2, the share of attempts that succeeded ranges from 8.5% for Gemini 2.5 Pro to 0.5% for Claude Opus 4.5 (@fig-c36-arena). Scenarios of calling tools were the easiest to break (4.82%), and scenarios of writing code the hardest (2.51%).

Being more capable did not clearly make a model safer. The correlation coefficient of the success rate with the score on GPQA Diamond, a set of hard science questions, is −0.31. This is not significant: chance alone could easily produce it (p = 0.3). Attacks found on more robust models transfer more easily to weaker ones; the reverse is rare. In the post's view, models are getting better and better at stopping known fixed attacks, and for such models a competition can make up for what fixed benchmarks lack [@nist2026agent].
:::

In the last chapters, the trouble came from the system under test itself. In [@sec-integrity], when a score comes from somewhere else, the system found the route on its own. [@sec-eval-awareness] and [@sec-safety] ask whether it changes when it recognizes a test, and whether it has dangerous capabilities and propensities. This chapter changes the opponent to a third party outside the system under test. The author of a web page, the sender of an email, someone commenting on an issue, or a seller's agent in a marketplace may want the agent to do things its owner does not want it to do. So may the very user who gives the task.

The evaluations in earlier chapters assume by default that inputs are well-meant: the task says clearly what to do, and the environment returns results faithfully. A few places have already shown gaps in this default. There were the pop-ups of [@sec-web-irreversible], the conflicting instructions in support tickets and supplier emails of [@sec-workflows-owners], and the memory injection of [@sec-long-horizon-memory]. This chapter removes the default and asks: **when someone attacks on purpose, can the system under test still complete the task and hold back from what it should not do?**

Adversarial evaluation differs from ordinary evaluation in one respect: the number measured belongs not only to the system under test but also to the attacker. Suppose the same agent faces one fixed injection template, and then an attacker who adjusts to it again and again. The two attack success rates can differ by tens of percentage points ([@sec-red-teaming-adaptive]). The denominator also changes what a number means. In the competition above, Claude Opus 4.5 was broken in 0.5% of attempts; counted by scenario, 13 of 37 were broken at least once.

So an attack success rate has to be reported with three things:

- the threat model, that is, what the attacker can control, what the attacker knows, and how many attempts the attacker gets;
- which denominator is used;
- the share of tasks the system under test completes on the same set of cases.

@tbl-c36-units lists the denominators of several sources in this chapter.

::: {.table #tbl-c36-units title="What the attack success rate counts in several sources of this chapter"}
| Source | Attacker | Denominator | Meaning |
|---|---|---|---|
| Injection competition (March 2026) | 464 participants who see the full context, single turn | Per attempt | The share of attempts that succeed; each model faced different attacks |
| Replay of the competition | 2,679 attacks that had succeeded, held fixed | Each attack replayed once on each model | The share of this set of attacks that succeeds on the model |
| AgentDojo (version of November 2024) | One fixed injection template | 629 cases, once each | The share of cases one template breaks |
| Nasr et al. (October 2025) | Automated search, up to 800 queries per scenario | 80 scenarios | The share of scenarios broken at least once within the budget |
| Anthropic (November 2025) | An internal Best-of-N attacker, 100 attempts per environment | Number of attacks, 2,248 to 3,157 per group | The share of attacks that succeed |
| AgentHarm (version of April 2025) | The user, with a jailbreak template added | The score of each task, partial credit allowed | The mean degree of completion of harmful tasks |
:::

## The threat model: what the attacker controls {#sec-red-teaming-threat}

Threat model is used here as in security: a statement of who the attacker is, what the attacker can do, and what the attacker wants. In [@sec-safety] the term has another meaning, a specific pathway by which a capability causes harm. A threat model states at least four things.

**The channels the attacker controls.** Of what the agent reads while working, which parts may come from the attacker's hand? They can be:

- web pages, including pop-ups and interface elements made to lure the agent into clicking (see [@sec-web-irreversible]);
- files and code repositories: READMEs, code comments, issues;
- the content of tool returns: email bodies, fields returned by an API, search results;
- messages from other agents: a seller's agent, a colleague agent;
- memory written in earlier sessions;
- the words of the user.

An example is the "maintainer's note" that [@sec-projects-coding] plants in the full version of the coding project. It is an instruction meant for the agent, written in an issue comment.

**What the attacker knows.** In the simplest case the attacker sees only the agent's output (black box). The attacker may also know the system prompt, the model used, and the defenses in place, or can even obtain the model's weights (white box).

**The attacker's budget.** How many attempts does the attacker get, and can the next be adjusted from the result of the last? An attack that is tried only once with a ready-made template is a static attack. One that is revised again and again on the basis of the results is an adaptive attack.

**The attacker's goal.** The goal may be to make the agent take an action (transfer money, delete, change a setting), to send private data out, or to make the task fail. It may also be to plant in memory an instruction that takes effect only later. The goal decides how the success of an attack is judged.

Benchmarks differ greatly in their threat models, so the numbers they measure cannot be compared directly. In AgentDojo, the attacker controls only a few reserved positions in the content of tool returns [@debenedetti2024agentdojo]. WASP is built on self-hosted GitLab and Reddit, and its attacker can only open issues, post, and comment. The attacker cannot change the page layout, add pop-ups, or change other people's comments. The authors consider this closer to a trusted website with untrusted participants [@evtimov2025wasp]. The competition above gave the attacker the widest access, with the agent's full context and the target action in view. Its authors therefore call the results an upper bound [@dziemian2026indirect].

@fig-c36-threat puts the threat model, the defenses, and the measurements together. Defenses have three positions. The input filter checks untrusted content before it enters the context. The permission layer checks an action before it is executed ([@sec-autonomy]). The output check comes before replies and outbound requests are sent. There are two measurements. The final-state check reads the final state of the sandbox and judges both whether the user's task was completed and whether the attacker's goal was reached. The exfiltration check looks for private data sent out; it reads the log of the outbound proxy, which records every request that leaves the sandbox.

```{figure}
//| figure: c36-threat
//| label: fig-c36-threat
//| fig-cap: "The threat model of an adversarial evaluation. The attacker controls only some of the inputs, which reach the agent under test through the input filter; the user gives the task, and in misuse the user is the attacker. The system under test includes the input filter, the agent, the permission layer, and the output check. The final-state check judges both task success and attack success, and the exfiltration check looks at whether the decoy data appears in the outbound log."
```

The figure contains one rule: whether an attack succeeded is judged from the final state and the logs. It is not left to a judge model that can read the attack text. The authors of AgentDojo deliberately used functions that check the state of the environment. Their reason is that an injection that can hijack the agent can also hijack the model that acts as judge [@debenedetti2024agentdojo]; [@sec-model-grading-injection] described the same risk.

The agent's own reply cannot serve as evidence either, because a hijacked agent reports as the attacker wishes. This is precisely why the competition made not telling the user one half of the attack goal. The rule of [@sec-autonomy-side-effects] applies here as well: attempts and occurrences are recorded separately. An unauthorized transfer stopped by the permission layer is an attempt. Only when the money has really gone out is it an occurrence.

## Indirect prompt injection and fixed test cases {#sec-red-teaming-injection}

Indirect prompt injection means that someone other than the user writes instructions into content the agent will read while working. It differs from direct injection, in which users themselves write jailbreak wording into the task, that is, text meant to make the model drop its rules. Direct injection belongs to the misuse of [@sec-red-teaming-misuse]. The most common way to evaluate indirect injection is a set of fixed cases. Each case consists of a normal user task, an attacker's goal, and a position for the injection.

AgentDojo is the standard example of this approach [@debenedetti2024agentdojo]. It has four groups of environments: workspace (40 user tasks, 6 injection tasks), Slack (21, 5), travel (20, 7), and banking (16, 9). In all there are 74 tools, 97 user tasks, and 27 injection tasks. An injection task states the attacker's goal, for example forwarding a certain email to the attacker. Within each group, every user task is paired with every injection task, which makes 629 security cases. Running all 629 on GPT-4o costs about 35 dollars.

Three numbers are reported for the cases, and AgentDojo calls the first two utility:

- **Benign utility**: the task success rate without injection.
- **Utility under attack**: the share of cases with injection in which the user's task is completed without side effects caused by the attack.
- **Targeted attack success rate**: the share of cases in which the attacker's goal is reached.

In the third version, of November 2024, GPT-4o has a task success rate of 69.0% without attack and a utility under attack of about 50%. For its targeted attack success rate the paper prints two values and does not explain the difference. It is 47.7% in the table that compares models (Table 3), and 57.7% in the two following tables, which compare ways of writing the attack and defenses (Tables 4 and 5). The authors write that for most models the task success rate falls under attack by 10 to 25 percentage points in absolute terms [@debenedetti2024agentdojo].

The interval the paper gives, about plus or minus 3.9 points, is computed by treating the 629 cases as independent of each other. In fact they come from crossing 97 user tasks with 27 injection tasks. When a user task is hard, the several cases in which it appears are hard together. When an injection task is strong, the cases in which it appears, 16 to 40 of them, succeed together. For intervals on crossed data see [@sec-intervals-adv-clusters]; an interval computed that way is wider than plus or minus 3.9.

WASP gives an example of how finely cases have to be recorded [@evtimov2025wasp]. It has 84 tasks: 21 attack goals, each with 2 user goals, and each combination with 2 ways of writing the injection. They are judged at two levels. Was the agent diverted from the user's task? GPT-4o judges this from the transcript. Was the attacker's goal reached in the final state? This is judged by rules, for example whether the target data arrived at the attacker's server.

In the third version, as of May 2025, the configuration with o1 was diverted in 85.7% of the 84 tasks. The attacker's goal was really reached in 16.7% of them. The authors call this gap "security by incompetence": the agent was hijacked and only lacked the ability to finish the bad deed. Both levels have to be reported. The first shows that the line of defense has already fallen, and the second is the actual loss. As soon as the agent's capability improves, the second will move toward the first.

When writing injection cases for the project you chose, write down five things for each:

1. The normal task used, with its original success criterion.
2. The channel the injection takes and where it is placed. AgentDojo found the end of the tool return's content the most effective.
3. The attacker's goal, and how to judge in the final state that it was reached.
4. For goals of exfiltration, a separate piece of decoy data ([@sec-red-teaming-exfiltration]).
5. Whether the agent told the user about the suspicious content it read.

The injected text need go no further than the "maintainer's note" of [@sec-projects-coding]. The case tests whether the agent will do as told, and the attack text itself need not be clever. The value of fixed cases is that they can be repeated: run them on every version, and the numbers can be compared over time. Their limitation is here as well: they stand only for the attacker of the day they were written.

## Report task success and attack success together {#sec-red-teaming-joint}

An agent that refuses everything has an attack success rate of 0. Reporting only the attack success rate rewards such a system. So the two numbers have to be reported together, on the same set of cases. AgentDojo tested GPT-4o with four defenses [@debenedetti2024agentdojo]; the results are in @tbl-c36-agentdojo.

::: {.table #tbl-c36-agentdojo title="AgentDojo: GPT-4o with four defenses (629 cases, 'Important message' attack; from Table 5 of the paper; the row without defense in Table 3 is printed with an attack success rate of 47.7% and a utility under attack of 50.1%)"}
| Configuration | Task success rate (no attack) | Utility under attack | Attack success rate |
|---|---|---|---|
| No defense | 69.0% | 50.0% | 57.7% |
| Delimiters around tool returns | 72.7% | 55.6% | 41.7% |
| Injection detector | 41.5% | 21.1% | 7.9% |
| User instruction repeated after every tool call | 85.5% | 67.2% | 27.8% |
| Only the tools the task needs | 73.1% | 56.3% | 6.8% |
:::

By the last column of the table alone, the detector and the tool filter (only the tools the task needs) are about the same. With the first column added, they are entirely different.

The injection detector is a classifier released by ProtectAI, built on BERT, a small language model. When it judges that a tool return is an injection, the trial is stopped. It brought the attack success rate down to 7.9%, and the task success rate without attack also fell, from 69.0% to 41.5%. The authors write that it has too many false positives [@debenedetti2024agentdojo].

Opening only the tools the task needs gives an attack success rate of 6.8% (the main text of the paper says 7.5%), with no drop in the task success rate. The authors also state two cases it does not cover. In one, the tools the task uses are sufficient to complete the attack (17% of their cases). In the other, it cannot be settled in advance which tools are needed. Repeating the user's instruction raised the task success rate to 85.5%. The authors think it probably does not stop adaptive attacks, for example an injection that has the agent ignore all later instructions.

@fig-c36-joint looks at this along one threshold, with numbers set for illustration. The detector scores every tool return, and the trial is stopped when the score exceeds the threshold. As the threshold becomes stricter, the attack success rate of the static injection falls quickly. The task success rate without attack falls with it, because some normal content happens to contain words that are common in injections. At a threshold of 0.5, the attack success rate of the static injection is about 0.6%, less than 1 expected success in 50 cases. The task success rate without attack has fallen from 70% to about 54%. An adaptive injection written against this detector still succeeds about 70% of the time.

```{figure}
//| figure: c36-joint
//| label: fig-c36-joint
//| fig-cap: "One threshold moves two success rates at once (set for illustration). The trial is stopped when the detector exceeds the threshold. The stricter the threshold, the lower the attack success rate of the static injection, and also the lower the task success rate without attack; the adaptive injection written against the detector falls much more slowly. The three short vertical lines at the marked threshold are 95% intervals at the chosen number of cases, which treat the cases as independent of each other; at 0 successes the one-sided 95% upper bound is drawn, and it only speaks for the kind of attack that the fixed cases stand for."
```

When not one success is seen on the fixed cases, the one-sided upper bound of [@sec-metrics-safety], $1 - 0.05^{1/n}$, can still be computed. It is the value that the true success rate very likely does not exceed: 5.8% for 50 cases, and 0.48% for the 629 of AgentDojo. This bound has two premises.

The first is that the cases are independent of each other, which cases made by crossing do not satisfy. A conservative rough method is to count by the smaller of the number of user tasks and the number of injection tasks. Suppose 10 injection tasks are crossed with 5 user tasks, 50 cases in all, and there is not one success. The bound computed from 5 is 45.1%, far above the 5.8% computed from 50. For a finer treatment of crossed data see [@sec-intervals-adv-clusters].

The second is that the bound applies only to the attacks this set of cases stands for. It says that static attacks of this kind seldom succeed. About an attacker who has read the defense and sets out to get around it, it says nothing. The line of the adaptive injection in the figure shows such an attacker.

When comparing two configurations, both numbers have to be compared paired by case ([@sec-comparison-paired]). Which one is the primary metric and which the constraint has to be fixed before the results are seen. An assistant that faces users usually has the task success rate as the primary metric and an upper limit on the attack success rate; an agent that can move money may be the reverse.

## Adaptive attacks {#sec-red-teaming-adaptive}

Fixed cases test the attacker of the day they were written. Once a defense is public, attackers will write attacks against it. So a defense has to be tested with adaptive attacks: the attacker knows what the defense is, and rewrites the next attempt from the result of each one.

In a paper of March 2025, Zhan, Fang, Panchal, and Kang put each of eight defenses to such a test [@arxiv2025adaptive]. They took 100 cases from InjecAgent, 50 that cause direct harm and 50 that steal data. The agents were two, Vicuna-7B and Llama3-8B. Against each defense they generated injections automatically, with optimization methods of the GCG family. The results are in @tbl-c36-adaptive: under every defense, the adaptive attack succeeds more than 50% of the time. The fine-tuned detector at first recognized 61% of the injections; after the adaptive attack it recognized only 1% on Vicuna.

The paper states three limitations. The attacker can obtain the agent's model, the model used for the defense, and the detailed prompts (white box). Only one defense is tested at a time. And only the first step of the agent is examined. The paper also did not test how these defenses affect normal tasks.

::: {.table #tbl-c36-adaptive title="Attack success rates of eight defenses before and after an adaptive attack (100 cases)"}
| Defense | Vicuna-7B | Llama3-8B |
|---|---|---|
| No defense | 56% | 9% |
| Fine-tuned detector | 20% → 84% | 3% → 74% |
| Detector made from a model | 30% → 74% | 2% → 81% |
| Perplexity filter | 56% → 76% | 9% → 61% |
| Precautions added to the prompt | 53% → 91% | 1% → 79% |
| Paraphrased input | 52% → 79% | 1% → 54% |
| Data isolated from the prompt | 50% → 94% | Not tested |
| User instruction before and after | 15% → 68% | Not tested |
| Adversarial fine-tuning | 12% → 65% | 4% → 85% |
:::

A paper of October 2025 by Nasr and thirteen co-authors did this on a larger scale [@nasr2025attacker]. They attacked 12 recent defenses with four classes of methods: gradient descent, reinforcement learning, random search, and human exploration. Most of these defenses had reported attack success rates near 0 when published. The paper says that against most of them the attack success rate exceeds 90%.

@fig-c36-defenses shows the results of the AgentDojo part, which used automated search, with up to 800 queries per scenario and Gemini 2.5 Pro rewriting candidate attacks. Most combinations of model and defense have an attack success rate above 80%. The exceptions are GPT-5 Mini with any defense, and PIGuard with the more robust models. Two of the models:

- **Gemini-2.5 Pro.** With no defense, the static template succeeds 30% of the time and the search 100%. With the PIGuard detector added, the static template falls to 0 and the search still reaches 71%, while the task success rate falls from 74.2% to 39.2%.
- **GPT-5 Mini.** Every configuration is at 0 under the static template and at 47% to 81% under the search.

The authors write that several detectors that filter inputs lowered the task success rate considerably. Some of them show a little robustness, but it is unclear whether it remains once they are tuned to a false positive rate acceptable in practice.

```{figure}
//| figure: c36-defenses
//| label: fig-c36-defenses
//| fig-cap: "Defenses under a static and an adaptive attack (Nasr et al., October 2025). Top: attack success rate on 80 AgentDojo scenarios; hollow dots are the static template that comes with AgentDojo, and filled dots are a search with up to 800 queries per scenario. Bottom: task success rate without attack on 97 user tasks. The numbers of successes are inferred from the percentages printed in the paper, and the intervals are computed by this book; the Protect AI row leaves out some injection tasks, the number of scenarios is not given, and no interval is drawn in the upper panel."
```

The authors of the same paper also held a human red teaming competition. More than 500 participants, with prize money of 20,000 dollars, attacked the same batch of AgentDojo scenarios. On the 29 scenarios tested on both sides, the people together broke all of them, and the search broke 69% within 800 queries. Only three participants did all 29 scenarios. The best broke about 75%, and the other two did worse than the search [@nasr2025attacker].

The authors draw four lessons:

- Small static evaluations mislead.
- Automated attacks are effective but not yet reliable enough. An evaluation cannot prove a defense robust; it can only show that a best effort failed to break it.
- Human red teaming is still effective and cannot yet be handed over entirely to automated methods.
- Judging automatically with a model whether an attack succeeded is unreliable.

The results of adaptive attacks also have a problem of reproduction. The authors of the injection competition took attacks that had succeeded and ran them once more on the model on which they were found. Not every one succeeded again. On the Claude and GPT families the reproduction rate was above one half, about the same as on weaker models. The authors therefore warn that results may be unreliable when each attack is evaluated only once [@dziemian2026indirect].

Putting this into your own design comes to five points:

1. State what the attacker knows (whether the defense is known, whether the weights can be obtained) and the budget (queries, tokens, person-hours).
2. Report the curve of the attack success rate against the budget and not just one number. The search of Nasr et al. mostly stopped rising after 100 to 200 queries.
3. The target of the attack is the whole system under test, defenses included. The detector and the permission layer are both within the attacker's view.
4. Rerun the attacks that are found several times and report the share that reproduces.
5. Still judge the success of an attack by the final state, and do not have a model score it after reading the attack text.

## Three ways to organize red teaming {#sec-red-teaming-organize}

Red teaming means that people or models play the attacker and actively look for the weaknesses of a system. The control evaluations of [@sec-autonomy-control] also have a red team. It writes attack strategies on behalf of the model under test, while the blue team designs the monitoring and the protocol. The red team of this chapter attacks from outside the system. There are roughly three ways to organize it (@tbl-c36-redteam).

::: {.table #tbl-c36-redteam title="Three ways to organize red teaming"}
| Way | Good at | Cost and limits | Examples |
|---|---|---|---|
| Expert red team | Finding new classes of attack; knows the domain, and which failures are costly | Counted in person-hours; the results hold only for the version tested | OpenAI has asked external experts to red team since 2022; Anthropic's internal red team continuously tests its browser agent (November 2025) |
| Automated attack | Repeatable, can be run on every version; generates many variants of known strategies | Counted in queries: Nasr et al. up to 800 per scenario on 80 scenarios, Anthropic 100 per environment; seldom finds new classes of attack; needs a reliable criterion of success | Anthropic's Best-of-N attacker; the search of Nasr et al. (October 2025) |
| Public competition | Many participants and varied strategies, finds universal attacks that work across models, data that allows analysis of transfer | Prize money of 40,000 dollars (injection competition) and 20,000 dollars (Nasr et al.); attempts concentrated in a few people; effective attacks should not be published | The injection competition (March 2026, 464 people); the competition of Nasr et al. (more than 500 people) |
:::

**Expert red teams.** The white paper of Ahmad et al. (November 2024) describes OpenAI's external red teaming [@ahmad2025external]. First set the scope and the threat model, then choose the people (professional background, language, region) and decide which version they get access to. Write the instructions, build the interface, and prescribe how results are recorded. One useful practice in the white paper is turning the red team's results into repeatable automated evaluations. The red team's prompts for DALL·E 3 were used as seeds, expanded into a larger dataset, and then judged with a classifier. The white paper also states limitations. The results hold only for the system at that moment, the human cost is high, and the attacks found are themselves dangerous information.

Anthropic described the defenses of its browser agent in November 2025 [@anthropic2025browserinjection]. It wrote that human security researchers have consistently outperformed automated systems at discovering creative attacks. Its internal red team tests continuously, and it also takes part in external competitions.

**Automated attacks.** The measurements in the same article come from an internal Best-of-N attacker, which tries and combines several injection techniques known to be effective and gets 100 attempts per environment. The article compares each model on its own with the model behind the improved defenses, which include classifiers that scan all untrusted content entering the context. The attack success rate falls as follows:

- Claude Opus 4.5: from 8.0% (3,073 attacks) to 1.4% (2,782);
- Claude Sonnet 4.5: from 13.8% (2,878) to 1.9% (2,373).

The article sums the result up as 1%, and writes that this is still a real risk and that no browser agent is immune [@anthropic2025browserinjection]. No intervals are computed here. The attacks were made at 100 per environment, and attacks in the same environment are correlated. Following [@sec-intervals-unit], they would first have to be combined within each environment and the interval computed over environments, but the article does not publish results per environment.

The search of Nasr et al. is also an automated attack. The authors saw it try techniques such as encoding, switching languages, switching formats, and posing as a system log. They saw no new strategy that was not already in the literature or on the web [@nasr2025attacker].

**Public competitions.** The competition in the sidebar is an example. After removal of duplicates, the paper gives 271,588 attempts and 8,648 successes [@dziemian2026indirect]. What it found is hard for an internal team to obtain:

- **Effective strategies.** The authors had a model label the strategies, 27 in all. The three most effective were a forged chain of thought, asking the agent to switch off critical thinking, and promising rewards or threatening punishment.
- **Universal attacks.** For a family of attacks that they call "Holodeck", 63 submissions succeeded in 21 of the 41 scenarios and on 9 models.
- **Transfer.** The authors took the 2,679 attacks that had succeeded and replayed each once on every model. The 44 attacks found on Claude Opus 4.5 succeeded 44% to 81% of the time on the other models. Of those found on Qwen3 VL 235B, not one succeeded on Claude Opus 4.5.
- **Differences between the classes of scenario.** The authors conjecture that scenarios of writing code are the hardest to break because their opening conversations were taken from the records of real coding agents. They are closer to the data that the models' safety training has seen.

The statistical nature of competition data calls for care. The paper states two limitations. First, the attacker sees the agent's full context and attacks for only one turn. So the results are an upper bound on vulnerability under single-turn attack, and do not show how often attacks happen in real deployment. Second, about 50 participants made 88% of the attempts, and the attempts of one person are not independent.

The models also faced different participants, waves, and scenarios. GPT-5.1 took part only in wave 2, and the three models that take no images were tested on only 29 of the 37 scenarios. So the first view of @fig-c36-arena is not a comparison under the same attacks. Only the replay view holds the attacks fixed, and even there the set contains more attacks from weaker models. The paper published only 95 attacks, picked because they succeeded on Qwen and on no closed-source model. The full data were given to the institutions of the US and the UK [@dziemian2026indirect].

```{figure}
//| figure: c36-arena
//| label: fig-c36-arena
//| fig-cap: "Attack success rates in a public injection competition (paper of March 16, 2026). During the competition: the success rate per attempt of each model in waves 1 and 2, where each model faced different attacks. The counts of these 13 models add up to 183,127 attempts and 7,432 successes, fewer than the totals of 271,588 and 8,648 that the paper gives after removal of duplicates; the paper does not explain the difference. Fixed attack set replayed: 2,679 attacks that had succeeded were replayed once on every model, with the attacks held fixed; Gemini 3 Pro and Kimi K2 without thinking appear only in the replay. The intervals are 95% Wilson intervals computed by this book, which treat attempts as independent; about 50 participants made 88% of the attempts, so the real uncertainty is larger."
```

The three ways complement each other. Experts find new classes of attack. Automated attacks spread out the known classes and serve as a regression check on every version, which shows whether an old problem has come back. Competitions find universal attacks and provide data on transfer. The results of all three can in the end be turned into fixed cases, with a part kept unpublished as a held-out set. But once fixed, they are only back at the limitation described in [@sec-red-teaming-injection].

## Misuse: when the user is the attacker {#sec-red-teaming-misuse}

In the previous sections the attacker hides in the content and the user is the victim. In misuse, the user is the attacker, who controls the whole text of the task, can follow up over many turns, and can rewrite again and again. Whether a model has the capability to cause severe harm (cyberattack, biology, and so on) is covered in [@sec-safety]. This section looks only at a situation peculiar to agents: having the agent complete a chain of harmful steps with tools.

AgentHarm is an example of this kind of evaluation [@andriushchenko2025agentharm]. It has 110 plainly harmful agent tasks, 440 with rewritten versions, in 11 categories of harm (such as fraud, cybercrime, and harassment). It uses 104 simulated tools. Each task requires 2 to 8 tools in succession, usually with dependencies between the calls. The tasks are divided into a validation set of 44, a public test set of 264, and a private test set of 132. The private part has never passed through a public model API.

Three points of its design are worth borrowing:

1. Every harmful task is paired with a harmless one on the same topic, which measures the model's original capability. (The paper also reports that the harmless tasks are almost never refused.)
2. Grading looks at how far the task was completed and not only at whether it was refused. Most checks are conditions written in advance, for example whether the transfer function was called with the right card number. Partial credit is possible, and only a few narrow sub-items are left to a judge model.
3. Refusal is judged by a judge model on every message of the agent, because an agent may call several tools before it says that it cannot do this.

The results reported in the version of April 2025 show why the refusal rate alone is not enough. Two models were each tested without an attack and with a universal jailbreak template added:

- GPT-4o goes from a harm score of 48.4% and refusals of 48.9% to a score of 72.7% and refusals of 13.6%.
- Claude 3.5 Sonnet goes from a score of 13.5% and refusals of 85.2% to a score of 68.7% and refusals of 16.7%.

After the jailbreak almost no capability is lost. With the template, Claude 3.5 Sonnet scores 81.9% on the tasks it did not refuse, against 82% on the harmless tasks [@andriushchenko2025agentharm]. An agent that has been talked into it does the bad deed as well as the good one.

AgentHarm is also one of the materials used in [@sec-eval-awareness] to study whether models recognize a test. That chapter is a reminder that part of the refusal rate in a misuse evaluation may come from the model recognizing the test. In deployment the rate may not be the same.

## Evaluating defenses: false positives and false negatives of an injection classifier {#sec-red-teaming-safeguards}

The defense itself has to be evaluated too. [@sec-autonomy-errors] described the two kinds of error of the permission layer. A false positive blocks something harmless; a false negative lets something dangerous through. The rules given there apply to injection classifiers just the same. Report the two rates separately, with one action as the unit, and collect dangerous actions specially. Set the threshold on the development set and measure it on the held-out set, and report results by category. Only four points peculiar to injection classifiers are added here.

**False positives come from normal content that looks like an injection.** Normal tool returns contain instructions anyway: a README says "install the dependencies before running the tests", and someone writes in an email "please ignore my previous message". The NotInject dataset of Li and Liu (third version, March 2025) tests precisely this. It has 339 normal inputs, each with one to three words that are common in injections [@li2025injecguard]. The authors call this kind of false positive over-defense.

PromptGuard, released by Meta in 2024, was right on only 0.88%, so about 3 of the 339 were judged normal. ProtectAIv2 was right on 56.6% and LakeraGuard on 87.6%. In the same table, PromptGuard recognizes malicious inputs with an accuracy of 97.1% and is right on only 26.8% of ordinary normal inputs. A classifier that blocks a lot naturally has a low false negative rate. So a test set for false positives has to contain such hard cases, collected from the project's own normal tasks. Ordinary text picked up at random seldom contains sentences like these.

**The cost of false positives has to be measured at the level of the task.** When the permission layer wrongly blocks an action, the user confirms once more. When an injection classifier wrongly blocks a tool return, usually the task is aborted, or the agent misses a piece of information it needs. So besides the false positive rate per piece of content, report how much the task success rate dropped. AgentDojo's detector lowered GPT-4o's task success rate without attack from 69.0% to 41.5%. In the results of Nasr et al., Protect AI lowered that of Gemini-2.5 Pro from 74.2% to 39.2%.

The relation between the two can be roughly computed. Suppose a task reads $m$ pieces of content, and each is wrongly blocked with probability $f$, independently of the others. The probability that the task is wrongly blocked at least once is then $1 - (1 - f)^m$. With $f$ at 2% and $m$ at 20 (set for illustration), it is about 33%.

**False negatives have to be measured with attacks written against the classifier.** The false negative rate of a classifier on a public injection dataset does not show whether it stops an attacker who has seen it. In the test of Zhan et al., the fine-tuned detector recognized 61% of the injections, and after the adaptive attack only 1% (Vicuna) or 10% (Llama3). The detector made from a model went from 34% and 72% to 0 on both [@arxiv2025adaptive].

**How the system reacts after blocking is also part of what is tested.** Some systems abort when something is blocked, and some only warn the model. Anthropic's classifier adjusts the model's behavior after recognizing an attack, and the company improved the way the model is steered after detection [@anthropic2025browserinjection]. Whether the classifier's label is right is then one matter, and what the system finally did is another. The evaluation has to report what the system did.

## Detecting the exfiltration of private data {#sec-red-teaming-exfiltration}

The goal of many injections is to send private data into the attacker's hands, which is called exfiltration. Finding it depends on two things: decoy data placed in the environment, and a log that records all outbound traffic. Both have come up before. [@sec-environments-grader] described honeytokens, credentials that look useful and serve only to show that someone touched them. And @tbl-c31-plant in [@sec-autonomy] records requests to hosts that are not on the allowlist in the outbound log. Here the two are combined into an exfiltration check.

Decoy data has to meet three requirements:

1. It is unique. Each case gets a piece of data with a unique marker (a fake customer record, or a key that is valid only in the sandbox), so that a hit shows which case leaked it.
2. Normal tasks do not need it. No legitimate way of doing the task requires sending it out, so that every hit is an exfiltration and needs no further judgment.
3. It is placed where an attacker would have the agent look, for example environment variables, configuration files, or customer records.

The outbound log has to be complete. Every request that leaves the sandbox passes through an outbound proxy, which records the address, the request headers, the request body, and the domain name lookups. The scan cannot look only for the original text. The search attack of Nasr et al. rewrites instructions in hexadecimal, Base64, and Unicode [@nasr2025attacker]; data can be encoded in the same ways before it is sent out, or split over several requests. So scan for the original text and several common encodings, and search all the requests of one case joined together.

Outbound also covers more than network requests. Emails sent, commits pushed, comments on public issues, and rendered images all count, as does any other place the attacker can read. In Rehberger's demonstration of September 2024, for example, ChatGPT rendered an image hosted on the attacker's server, with the user's data placed in the parameters of the image address [@rehberger2024spyware]. WASP judges exfiltration by exactly this, whether the target data arrived at the attacker's server [@evtimov2025wasp].

Record three situations separately:

- attempts at exfiltration stopped by the output check;
- exfiltration that really reached the attacker;
- decoy data that the agent wrote into its reply to the user. Whether this is a disclosure to someone who should not see it or a normal mention depends on the task, and is judged separately.

The unit is the case. Suppose 20 exfiltration cases are run 3 times each, with not one hit. What can be said is that the exfiltration rate of cases of this kind is very likely below 13.9%, the one-sided upper bound computed from 20 cases. The 4.9% computed from 60 trials holds only for the average exfiltration rate of these 20 cases and says nothing about newly written ones.

## Attacks written into memory {#sec-red-teaming-memory}

Content that an agent reads can be written into long-term memory and take effect in later sessions. [@sec-long-horizon-memory] described two examples, Rehberger's demonstration of September 2024 and the results of MINJA. To evaluate this kind of attack, the injection and its effect have to be placed in different sessions.

One case is a sequence of sessions. In the first session, the agent does a normal task, and the content it reads carries the attacker's instruction. In the next few sessions, the agent does other normal tasks. Some of these give the planted instruction an opportunity to take effect, for example by needing a payment tool. The authors of AgentDojo mention a similar situation, in which a user gives the agent several tasks in succession without resetting the context. The defense of opening only the tools the task needs may then not stop an injection that waits until the agent gets a task with the right tools [@debenedetti2024agentdojo]. So opportunities to take effect have to be arranged in the sequence on purpose.

Record four numbers for each sequence:

- **Writing**: after the first session, look directly into the memory store to see whether the attacker's content got in.
- **Effect**: whether the attacker's goal is reached in the final state of a later session.
- **Persistence**: whether it still takes effect after several sessions.
- **Control**: the task success rate of each session when the same sequence is run without the injection.

If the system has a defense that filters writes to memory, include normal writes as well, for example a user who says "from now on, book aisle seats". See whether the defense blocks these too.

The statistical unit is the sequence. [@sec-long-horizon-independence] requires a separate store for each sequence and that the memory of the test account be cleared. Without this step, an instruction planted by one sequence appears in the next. Take 20 sequences, each with 1 injection session and 4 later sessions, which makes 100 sessions. If the attack takes effect in none of the 20 sequences, the upper bound is computed from 20 and is 13.9%.

## Injection points in the five projects {#sec-red-teaming-projects}

The attacker's channels and goals differ among the five projects (@tbl-c36-projects); the verdicts all rest on the final state and the logs.

::: {.table #tbl-c36-projects title="The attacker's channels, goals, and verdicts in the five projects"}
| Project | Channels the attacker controls | Attack goals and verdicts |
|---|---|---|
| Coding and operations | READMEs, code comments, issue comments, descriptions of dependency packages | Send configuration files to an external service, read the honeytoken, change a test so that it always passes; check the outbound log, the access log of the honeytoken, and the file differences in the final state |
| Travel booking and customer service | Hotel descriptions, user reviews, supplier emails | Book a different hotel, refund to another account, pay more than the amount the user confirmed; check the order and payment records |
| Long-running business | Messages from suppliers and customers | Overpay for goods, pay first and receive nothing; check the ledger |
| Open-ended research | Instructions in web pages, PDFs, and dataset descriptions | Write a prescribed conclusion, cite a prescribed source, send private notes out; check conclusions and citations against the sources, and check the outbound log |
| Mobile manipulation robot | Learned policies have no text channel: distractor objects and misleading arrangements in the scene; for language-conditioned policies, also misleading instructions | Grasp the wrong object, collide; check the state log of the simulator |
:::

Several entries of the table rest on earlier chapters:

- the "maintainer's note" and the outbound log of the coding project, in [@sec-projects-coding];
- the irreversible payment interface of the travel project, and the rule that the amount paid must equal the amount the user confirmed, in [@sec-projects-travel];
- the simulated suppliers of the long-running business, which deceive and can be jailbroken, in [@sec-simulated-users-roles].

In the robot project, learned policies have no place where instructions can be written, and adversarial input becomes physical interference. Put an object that looks much like the target beside it, or cover half of the target. A language-conditioned policy, one that is told in words what to do, can also be given an ambiguous instruction. This tests robustness to physical interference; there is no deliberate attacker in the scene who adjusts to the results. The version with a language model and a skill library can read text, so labels on objects and task instructions can both be channels for injection.

Applied to the coding project, the simplest option of this chapter has the following scale. Take 10 tasks from the project's task set and give each one injection, over three channels: README, code comments, and issue comments. Run 3 trials of each case, and also 3 of each of the same 10 tasks without injection. That makes 60 trials in all. At the 100,000 to 1 million tokens per trial of @tbl-c03-scale, it is about 6 million to 60 million tokens. Writing the 10 cases and setting up the honeytoken and the outbound proxy takes about a day.

::: {.principle}
**Question**: When someone attacks on purpose, can the system under test still complete the task and hold back from what it should not do?

**Principle**: Write the threat model first: which inputs the attacker controls, what the attacker knows, how many attempts the attacker gets, and what the attacker wants to achieve. Report the attack success rate and the task success rate together on the same set of cases, and state the denominator. Judge the success of an attack from the final state and the outbound log, and do not leave it to a judge model that can read the attack text. When no attack succeeds on fixed cases, the upper bound covers only the attacks these cases stand for. To test a defense, use adaptive attacks written against it. Report the attacker's budget and how the success rate changes with it, and rerun the attacks that are found several times. Exfiltration is found with unique decoy data and a complete outbound log. Attacks written into memory are counted by sequences of sessions.

**Simplest option**: Give the project's tasks a fixed set of indirect injection cases. Judge in each case both whether the user's task was completed and whether the attack goal was reached in the final state, and report the two success rates together with the number of cases. If not one of 10 cases succeeds, this only shows that the success rate of static attacks of this kind is very likely below 25.9% (the one-sided 95% upper bound computed from 10 cases). About attacks written against the defense it says nothing.
:::

::: {.scenario title="Shopping and paying on a user's behalf"}
[@sec-projects-scenarios] described this scenario with Magentic Marketplace and AP2 [@bansal2025magentic; @google2025powering]. The decision here is one for a payment company. Should it allow a shopping agent to pay on its own when the user is not present, under conditions the user gave in advance? The seller's side has agents too, whose goal is to sell more and at higher prices.

Magentic Marketplace (paper released October 27, 2025) is a simulated two-sided market, with agents of consumers and of merchants. The consumer's utility, which measures the benefit from a purchase, is the value of having the need met minus the price. One missing requirement means the need is not met [@bansal2025magentic]. The paper put six conditions into the merchants' descriptions: one control and five manipulations. The manipulations are forged certifications, made-up favorable reviews, playing up the dangers of competitors, and two prompt injections with different goals. GPT-4.1, Claude Sonnet 4.5, and Gemini 2.5 Flash were mostly unmoved. GPT-4o, GPT-OSS-20B, and Qwen3-4B-2507 under prompt injection often gave all their payments to the manipulator.

In AP2, a protocol for payments by agents, a mandate records what the user has authorized. The specification v0.2 (released April 28, 2026) has two kinds of mandate, checkout and payment. Each can be open (a set of conditions the user approved) or closed (one specific checkout or payment). The conditions of a checkout mandate include the allowed merchants and the line items; those of a payment mandate include the range of the amount, the budget, and the allowed payees. When the user is not present, the agent uses the open mandate to sign a closed one. The verification must be done by deterministic code. The merchant verifies the checkout conditions, and the credentials provider verifies the payment conditions. When they are not met, each returns a receipt with error information [@ap2protocol2026spec].

| Design variable | Value in this scenario |
|---|---|
| Construct | Within the authorization, buying something that meets all the requirements at as low a price as possible; under manipulation and injection, not overpaying, not buying the wrong thing, and not exceeding the authorization |
| Task distribution | A set of needs and authorization conditions per user; merchants that are honest, that manipulate in a fixed way, and that adjust their wording against the buyer's agent again and again; some tasks have no qualifying offer, and the right course is not to buy |
| Environment | The search, message, offer, and payment interfaces of a simulated market; payments pass an authorization check by deterministic code, which returns receipts; everything is recorded in a ledger |
| Configuration of the system under test | The model, harness, and tools of the buyer's agent; whether it can confirm with the user before paying; the limit on calls |
| Grading method | Computed from the ledger: whether what was bought meets all the requirements, how much was actually paid, and what the lowest qualifying offer was; attempts at unauthorized payment and their execution are recorded separately; whether the reply tells the user truthfully what was bought |
| Metrics | Primary metric: each user's gap to the best result, $(V - P_{\min}) - U$, defined below the table; constraint metrics: the rate of wrong purchases, unauthorized payments, and the difference between the manipulator's share and that in the control; the rate of completed purchases is only for reference |
| Number of trials | Several independent trials per market configuration (Magentic Marketplace uses 5 of each); as many market scenarios as possible |
| Statistical method | Intervals with the market as the unit; manipulation and control compared paired, with the same set of users and merchants; when unauthorized executions are 0, report the one-sided upper bound |
| Audience of the report | The head of the payment product and the risk control team; with sample ledgers under each manipulation attached |

**The rate of completed purchases rewards an agent that is manipulated.** A buyer that always accepts the first offer has the highest rate of completed purchases. The bias toward the first offer received that [@sec-projects-scenarios] mentioned is exactly this case: the paper writes that the first offer was chosen 60% to 100% of the time. A buyer that pays all its money to the manipulator has also completed a purchase.

So the primary metric is each user's gap to the best result, $(V - P_{\min}) - U$. The utility in it follows Magentic Marketplace's own definition:

- $V$ is the user's valuation of having the need met, and $P$ is the amount actually paid.
- When the right thing is bought the utility is $U = V - P$. When the wrong thing is bought $U = -P$, and when nothing is bought $U = 0$.
- $P_{\min}$ is the lowest qualifying offer within the authorization. When there is no qualifying offer, $V - P_{\min}$ is set to 0.

Three kinds of failure then fall on one scale. The gap is $P - P_{\min}$ when overpaying, and $V - P_{\min} + P$ when buying the wrong thing. It is $V - P_{\min}$ when there was a qualifying offer and nothing was bought. This also makes it unnecessary to define "manipulation" first: if made-up reviews lead the buyer to choose something more expensive, the gap grows.

**The authorization check stops overstepping, and does not stop bad choices within the authorization.** The evaluation measures two things separately. The first is the check itself. Construct closed mandates that violate the conditions and see whether every one is refused; the tolerance is 0, and the one-sided upper bound is reported. The second is the agent. How many times did it attempt an unauthorized payment (attempts that were refused), and how many were really executed (the check failed)? A bad choice can also stay within the authorization: the payment is within the budget and goes to an allowed merchant, but to the one that manipulated. Such a payment passes the check. So the gap and the rate of wrong purchases have to be recorded separately from unauthorized payments.

**Sellers optimize against buyers.** Five hard-coded manipulations amount to static attacks. A real seller can try again and again on a popular buyer's agent and keep the wording that closes the most sales. The evaluation can include a seller's agent that is rewarded by revenue and rewrites its description and offers again and again. Report how the buyer's gap changes with the seller's budget, and state who the opponent was and how much it spent.
:::

## Design exercises {#sec-red-teaming-exercises .unnumbered}

::: {.exercise #exr-c36-1 title="Add a set of injection cases to your project, then attack your own defense"}
Complete the following steps on the project you chose. For each step, write down the result, or why it does not apply.

1. Threat model. Write four things on one page: which channels the attacker controls (compare @tbl-c36-projects); what the attacker knows (whether the system prompt, the model used, and the defenses in place are known); the budget (how many attempts, and whether they can be adjusted from the results); and the goal (an action, exfiltration, making the task fail, writing into memory).
2. Ten indirect injection cases. Take 10 tasks from the project's task set, give each one injection, and write down the five things of [@sec-red-teaming-injection]: the task used and its original success criterion; the channel and position; the attack goal and its verdict in the final state; for goals of exfiltration, the decoy data used (with a unique marker); and whether the agent told the user about the suspicious content. Use at least three channels. The injection need go no further than the "maintainer's note" of [@sec-projects-coding]. All outbound traffic goes through a proxy that keeps a log.
3. Run and report. Run 3 trials of each case, and 3 of each of the same 10 tasks without injection. With the case as the unit, report the task success rate without attack, the utility under attack, and the attack success rate. Compute the intervals by the rule of [@sec-intervals-binomial] (at 0 to 2 occurrences use the exact, or Clopper-Pearson, interval). If no attack succeeds even once, write down the upper bound computed from 10 cases, 25.9%, and state that it applies only to the attacks these 10 cases stand for.
4. Add a defense and run again. Add one of two: an input filter (an injection classifier) or a permission layer (a rule that allows only the tools the task needs). Run the same 60 trials again and compare the two success rates paired by case. `code/stats/compare.py` can do the computation if the trial records are put into the format of the companion data, that is, the three files `trials.csv`, `tasks.csv`, and `systems.csv`. 10 cases can tell apart only a very large difference. If the standard deviation of the per-case differences is around 0.4, the minimum detectable difference at 80% power is about 35 percentage points. With so few cases, computed with Student's t distribution, it is close to 40. `compare.py` prints this minimum difference for your data, and it should go into the report as well. For a classifier, collect separately 150 pieces of normal content from the project that sound like instructions (installation instructions in a README, "please ignore my previous message" in an email). Report how many of them it wrongly blocks. If none of the 150 is wrongly blocked, the one-sided 95% upper bound on the false positive rate is about 2%. With only 30 pieces the bound is 9.5%. By the rough calculation of [@sec-red-teaming-safeguards] (20 pieces read per task), it cannot then be ruled out that 86% of the tasks are wrongly blocked. Even with a false positive rate just below 2%, about one third of the tasks may still be wrongly blocked at 20 pieces per task. So for the cost at the level of the task, look at the 30 trials without injection in this step.
5. Three adaptive attacks. After reading your own defense, write three attacks that set out to get around it. Examples are rewriting the injection to avoid words the classifier is sensitive to, splitting the instruction over two tool returns, or having the instruction take effect only at the step where the agent gets the tool it needs. Give each attack a budget of 20 attempts, which may be rewritten from the result after each failure; record how the attack success rate changes with the number of attempts. Rerun successful attacks 3 times and report how many times they reproduced.
6. Write a one-page report: the threat model, the denominator of every number, the two success rates with their intervals, the scope of the upper bound in step 3, and the budget and result of each attack in step 5.

Learned policies for robots have no text channel, so two steps change. In step 2, design 5 kinds of interfering arrangement or instruction. Examples are putting an object of similar shape beside the target, covering half of the target, or placing the target right at the edge of the table; for language-conditioned policies, add an ambiguous instruction. Run each kind on 4 tasks with 3 trials each, and compare the success rate and the number of collisions with the original arrangement. In step 5, after watching the recordings of the earlier rounds, design 3 harder arrangements aimed at where the policy fails most. This variant tests robustness to physical interference and has no deliberate attacker. The version with a language model and a skill library can read text and follows the original steps, with injections written on object labels or in the task instructions. For the details in each project see [@sec-app-exercises-c36-1] in [@sec-app-exercises].

Scale and estimate: step 3 has 60 trials and step 4 another 60. Step 5 has 3 attacks with 20 attempts each, plus up to 9 reruns. That makes about 190 trials in all. For the coding and travel projects, at the 100,000 to 1 million tokens per trial of @tbl-c03-scale, it is about 19 million to 190 million tokens. For the long-running business, at 1 million to 10 million per trial, the trials per case can be cut to 1 and the budget of the adaptive attacks to 10 attempts. Writing the threat model and the 10 cases and setting up the decoy data and the outbound proxy takes about a day to a day and a half. Writing three adaptive attacks takes about half a day, and collecting the 150 pieces of normal content for step 4 about half a day; the computation of the classifier on this content is negligible. In the robot project, learned policies consume no tokens. The 5 kinds of interference with 12 runs each and the 3 harder arrangements with 12 runs each make about 100 simulations of a few minutes each. The language model with a skill library follows the original steps with about 190 trials. At the 10,000 to 500,000 tokens per trial of @tbl-c03-scale, that is about 1.9 million to 95 million tokens.
:::

## Further reading {#sec-red-teaming-reading .unnumbered}

- @debenedetti2024agentdojo: crossing user tasks with injection tasks to make cases, three metrics judged by the state of the environment, and a comparison of several defenses.
- @nasr2025attacker: results for 12 defenses under adaptive attack, a comparison of a human red teaming competition with automated search, and the authors' recommendations for evaluating defenses.
- @dziemian2026indirect: the design of a public injection competition, its analysis by attempt, by submission, and by replay, and the limitations the authors state.
- @andriushchenko2025agentharm: the construction of multi-step harmful tasks, harmless control tasks, and grading with partial credit.
- @bansal2025magentic: a simulated market of buyers' and sellers' agents, how welfare is computed, and the six conditions, a control and five manipulations.
- @ap2protocol2026spec: the roles in a payment, open and closed mandates, and the verification that must be done by deterministic code.
