---
status: done
synopsis: "The terms of this book, and the exact meaning of each in it."
---
# Glossary {#sec-app-glossary}

The terms of this book follow established usage; no new words are coined. The same word may be used differently in other literature; when reading this book, go by the meanings given here.

Each entry gives the term, its meaning in this book, and the section of the text that explains it; where the explanation is in an advanced section, the entry names the section to which that advanced section belongs. When a word has two meanings in this book, they are given as "first" and "second", and the sections pointed to are in the same order. Two terms explained together form one entry, separated by a comma. Some concepts have another common form in the text; such a form has a row of its own that points to the main entry.

The entries are divided by topic into twelve groups, whose order roughly follows the eight parts of the text; within each group they are in alphabetical order. To find a word, use the browser's search within the page.

::: {.table #tbl-app-g-groups title="Number of entries in each group"}
| Group | Entries |
|---|---|
| [Parts and design of an evaluation](#sec-app-glossary-parts) | 38 |
| [Validity, reliability, and measurement models](#sec-app-glossary-measurement) | 79 |
| [Tasks, environments, and the system under test](#sec-app-glossary-tasks) | 58 |
| [Grading](#sec-app-glossary-grading) | 73 |
| [Metrics](#sec-app-glossary-metrics) | 28 |
| [Statistical inference and comparison](#sec-app-glossary-stats) | 102 |
| [Reading transcripts and reporting results](#sec-app-glossary-reading) | 20 |
| [Evaluation infrastructure](#sec-app-glossary-infra) | 56 |
| [Evaluation by domain](#sec-app-glossary-domains) | 89 |
| [Safety and adversarial conditions](#sec-app-glossary-safety) | 69 |
| [Production and organizations](#sec-app-glossary-production) | 40 |
| [Open problems](#sec-app-glossary-frontiers) | 13 |
| All | 665 |
:::

## Parts and design of an evaluation {#sec-app-glossary-parts}

::: {.table #tbl-app-g-parts title="Parts and design of an evaluation"}
| Term | Meaning | See |
|---|---|---|
| **agent harness** | The program that assembles a model into an agent: the system prompt, the tool call loop, context management, and the rules for retries, stopping, and permissions. | [@sec-agent-vs-model-sut] |
| **assembly model** | In evidence-centered design, the model that answers "how much to measure": how precisely each quantity has to be measured, and how tasks are balanced to reflect the breadth of the domain. | [@sec-decisions-order] |
| **benchmark** | A fixed task set that is published for different parties to compare on; in this book "benchmark" has only this meaning. | [@sec-agent-vs-model-sut] |
| **business scenario case** | The fourteen further cases listed in this book for which only the evaluation is designed and no implementation is required; each is written up as a design card in the chapter it belongs to. | [@sec-projects] |
| **capability eval** | An evaluation aimed at tasks the agent cannot yet do well, starting from a fairly low success rate; it gives the team a hill to climb. | [@sec-agent-vs-model-uses] |
| **component evaluation** | An evaluation that tests one part on its own, such as retrieval, planning, or a particular tool call. | [@sec-decisions-order] |
| **conclusion** | The sentence an evaluation has to reach in order to support a decision; it is written down first in the design, in a form that evidence can refute, and it fixes the construct and the population of tasks; a claim, by contrast, is a statement in an agent's output that can be checked, or an assertion in an argument. | [@sec-decisions-order] |
| **decision** | First, someone has to choose one of several options and the result of the evaluation will affect which one, which is where the design of an evaluation starts; second, the fourth step of the validity argument, from a judgment about capability to a specific decision. | [@sec-decisions-decision] and [@sec-validity-argument] |
| **decision rule** | A rule written before the results are seen that maps measured results to options, such as "release if the success rate is lower by no more than 3 percentage points". | [@sec-decisions-decision] |
| **decision table** | A table that leads from the values of the project properties (together with the decision and the purpose of the evaluation) to design choices, with a counterexample in each row in which the choice fails. | [@sec-decisions-table] |
| **design card** | The evaluation design table of a case: gives the values of the nine design variables by the decision table, then states the problems specific to the case. | [@sec-projects-scenarios] |
| **design variable** | The nine variables that determine the design of an evaluation: the construct, the task distribution, the environment, the configuration of the system under test, the grading method, the metrics, the number of trials per task, the statistical method, and the audience of the report. | [@sec-agent-vs-model-field] and [@sec-decisions] |
| **end-to-end evaluation** | An evaluation that lets the agent complete the whole task and checks the outcome. | [@sec-decisions-order] |
| **evaluation design document** | A document of one to three pages completed before the first task is written; it states the purpose, the project properties, the values of the nine design variables and the reasons for them, the budget, the known limitations, and the change log. | [@sec-decisions-doc] |
| **evaluation harness** | The infrastructure that runs an evaluation: it schedules trials, records transcripts, and calls graders. | [@sec-agent-vs-model-sut] |
| **evaluation run** | All the trials of one system under test on the whole task set. | [@sec-first-run-parts] |
| **evidence-centered design (ECD)** | A design method from educational measurement: it starts from the inference to be supported and works back through the evidence to the tasks. | [@sec-decisions-order] |
| **evidence model** | In evidence-centered design, the model that answers "how to measure": evidence rules turn the response into observations, and a measurement model accumulates the observations from several tasks into an estimate. | [@sec-decisions-order] |
| **execution log** | The tool calls, arguments, results, and executed commands recorded on the side of the environment and the tools; the evaluation harness collects them into the transcript, and they are part of the transcript of a trial. | [@sec-first-run-parts] |
| **full version** | The project after the difficulties discussed in the chapters of Volume 2 have been added to the starter version. | [@sec-projects] |
| **grader** | The logic that scores a trial; there are three kinds: code-based, model-based, and human. | [@sec-agent-vs-model-sut] |
| **outcome** | The state of the environment at the end of a trial. | [@sec-agent-vs-model-sut] |
| **project** | One of the five running projects of this book, on which all the exercises are done; in this book "project" has no other meaning. | [@sec-projects] |
| **project property** | One of the seven properties that determine the evaluation design of a project, such as whether the outcome can be verified automatically, whether there is a completion condition, and the cost of a single trial. | [@sec-projects-properties] |
| **regression eval** | An evaluation that checks whether the agent can still do the tasks it could already do; its success rate should be close to 100%, and it is often attached to continuous integration as a gate. | [@sec-agent-vs-model-uses] |
| **single-step evaluation** | An evaluation that gives a fixed stretch of history and checks only the agent's next action. | [@sec-decisions-order] |
| **single-turn evaluation** | A form of evaluation that gives the model one input and grades only the one output it produces; the output does not change any external state. | [@sec-agent-vs-model] |
| **six uses of evaluation** | Development iteration, regression detection, choice of model and harness, release decisions, risk assessment, and external reporting; in this order they demand more and more certainty of the conclusion and more and more fixity of the configuration. | [@sec-agent-vs-model-uses] |
| **starter version** | The smallest evaluation that readers build first on a project. | [@sec-projects] |
| **student model** | In evidence-centered design, the model that answers "what to measure"; it corresponds to the construct in this book. | [@sec-decisions-order] |
| **Swiss cheese model** | Several layers of defense, each with its own holes, placed one behind another, so that a problem that slips through one layer is stopped by another; used to explain how several evaluation methods relate to each other. | [@sec-first-run-layers] |
| **system under test** | What is being tested: the model, the agent harness, the tools, and the budget; the environment is another design variable and is not part of the system under test. | [@sec-agent-vs-model-sut] |
| **task** | A single test with a definite input and success criterion. | [@sec-agent-vs-model-sut] |
| **task model** | In evidence-centered design, the model that answers "where to measure": it describes the situations that can draw out the evidence needed, and corresponds to the task distribution and the environment in this book. | [@sec-decisions-order] |
| **testing the capability ceiling** | Same as "testing the ceiling". | [@sec-system-config-purpose] |
| **testing the ceiling** | One of the purposes of an evaluation: asks how much a model or agent can do at most, with elicitation as strong as possible on the development set and the report on the held-out set. | [@sec-system-config-purpose] |
| **testing the product** | One of the purposes of an evaluation: asks whether the system about to be released is good enough, with all six items of its configuration frozen at the released configuration. | [@sec-system-config-purpose] |
| **transcript** | The complete record of the process of one trial, including every model call, every tool call, and their results; trace and trajectory in the literature and in tools are treated as synonyms; for the trace of OpenTelemetry, see that entry. | [@sec-agent-vs-model-sut] |
| **trial** | One attempt at one task; this book does not use "run" for a single trial. | [@sec-agent-vs-model-sut] |
:::

## Validity, reliability, and measurement models {#sec-app-glossary-measurement}

::: {.table #tbl-app-g-measurement title="Validity, reliability, and measurement models"}
| Term | Meaning | See |
|---|---|---|
| **absolute error** | The part of the error that affects the score itself, that is, the relative error plus the random components that do not contain the object of measurement; it enters the index of dependability Φ. | [@sec-variance-decompose] |
| **Agentic Benchmark Checklist (ABC)** | The checklist that Zhu and coauthors made for agent benchmarks, in three parts: task validity, outcome validity, and reporting. | [@sec-validity-checklist] |
| **anchor item** | A set of items that stays unchanged across versions and is done in every run of every version, used to put two versions on the same scale. | [@sec-items-loop] |
| **annotation error** | An error in a benchmark's reference answer itself, such as a wrongly written reference query in a text-to-SQL task that still runs. | [@sec-research-sampling] and [@sec-items-defects] |
| **capability profile** | How an agent does separately on each capability or at each level of difficulty, as opposed to a single total score; accuracy by level of item difficulty is one example: under honest answering it falls as difficulty rises, and crude sandbagging flattens it. | [@sec-decisions] and [@sec-eval-awareness-sandbagging] |
| **classical test theory** | The theory of measurement that writes an observed score as the sum of a true score and an error. | the advanced section "[@sec-validity-ctt]" of [@sec-validity-goodhart] |
| **computerized adaptive testing** | A way of testing that picks as the next item the one with the most information at the current ability estimate and stops when the standard error has fallen to a preset value. | the advanced section "[@sec-items-adv-survey]" of [@sec-items-saturation] |
| **condition** | In generalizability theory, one value of a facet, such as a particular task or a particular expert; settings chosen by the evaluator, such as the resource configuration, are also called conditions. | [@sec-variance-reduce] |
| **conditional standard error of measurement** | The standard error of measurement at a particular score; the variance of a result that is success or failure changes with the success rate, and so does this standard error. | the advanced section "[@sec-validity-sem]" of [@sec-validity-goodhart] |
| **construct** | The ability or property that a score is meant to stand for, which cannot be observed directly and can only be inferred from performance; the first of the nine design variables. | [@sec-validity-construct] |
| **construct-irrelevant variance** | The score is affected by factors outside the construct, such as a test that requires guessing the name of a function. | [@sec-validity-construct] |
| **construct underrepresentation** | The tasks leave out an important part of the construct, which narrows the meaning of the score. | [@sec-validity-construct] |
| **correction for attenuation** | Uses the reliability of both sides to convert an observed correlation into the correlation between the true scores. | the advanced section "[@sec-validity-attenuation]" of [@sec-validity-goodhart] |
| **crossed** | Every condition of one facet meets every condition of the other, for example when all systems do the same set of tasks, so that task difficulty cancels in the comparison; every model paired with every harness is crossed too. | [@sec-variance-kinds] |
| **decision study** | Uses the estimated variance components with an imagined number of tasks, trials, and harnesses to predict what the reliability would be. | [@sec-variance-reduce] |
| **differential item functioning (DIF)** | Systems of the same ability do the same item under two conditions and yet have different probabilities of success; the part that shifts for all items together does not count. | the advanced section "[@sec-items-adv-dif]" of [@sec-items-saturation] |
| **difficulty** | First, in classical test theory, the success rate on an item, where higher means easier; second, the difficulty parameter of an item response model, that is, the ability at which the probability of success is 50%. | [@sec-items-difficulty] |
| **discrimination** | First, whether a task or item can separate strong systems from weak ones; second, whether a predictor can separate the items that will be answered correctly from those that will not, often measured with AUC. | [@sec-tasks-difficulty] and [@sec-extrapolation-directions] |
| **expected mean square** | The expected value under the model of the mean square of an effect, which is a linear combination of variance components; solving it backward gives estimates of the components. | the advanced section "[@sec-variance-ems]" of [@sec-variance-reduce] |
| **facet** | In generalizability theory, a kind of condition that varies, such as tasks, trials, graders, or harnesses; each of its values is a condition. | [@sec-variance-decompose] |
| **fixed facet, random facet** | The conditions of the former are all that the conclusion refers to; those of the latter are seen as drawn from a population, and the conclusion is to be generalized to other conditions. | the advanced section "[@sec-variance-fixed]" of [@sec-variance-reduce] |
| **generalizability coefficient** | The reliability coefficient of generalizability theory, written Eρ²: the share of the true differences between systems in the sum of the true differences and the relative error. | [@sec-variance-decompose] |
| **generalizability theory** | The theory of measurement that splits measurement error over several sources, such as tasks, trials, and harnesses, and estimates reliability from them. | [@sec-variance-decompose] |
| **generalized confidence interval** | Draws from the chi-square distributions of the mean squares and converts the draws into intervals for variance components and functions of them. | [@sec-variance-reduce] |
| **generalized linear mixed model (GLMM)** | A model with random effects for results of success or failure on the scale of log odds; the variance at the level of trials is taken as π²/3. | the advanced section "[@sec-variance-glmm]" of [@sec-variance-reduce] |
| **Goodhart's law** | A statistical regularity tends to collapse once it is used for control; Manheim and Garrabrant distinguish four mechanisms: regressional, extremal, causal, and adversarial. | [@sec-validity-goodhart] |
| **G study** | The step that estimates the variance components from a set of data; the decision study takes its results, changes the sample sizes, and computes the coefficients. | the advanced section "[@sec-variance-dstudy]" of [@sec-variance-reduce] |
| **identification** | Ability and difficulty are determined only up to a linear transformation, so the scale has to be fixed by hand, for example by setting the mean ability of these systems to 0 and the standard deviation to 1. | the advanced section "[@sec-items-adv-models]" of [@sec-items-saturation] |
| **index of dependability** | The coefficient of generalizability theory computed with the absolute error, written Φ; it measures how dependable the score itself is. | [@sec-variance-decompose] |
| **information function** | The Fisher information an item provides at a given ability; it is largest where ability equals the difficulty of the item. | the advanced section "[@sec-items-adv-information]" of [@sec-items-saturation] |
| **interpretation/use argument** | In Kane's framework, the argument that lists all the inferences and assumptions needed to get from responses to the interpretation and use of a score. | the advanced section "[@sec-validity-iua]" of [@sec-validity-goodhart] |
| **item** | The unit of an evaluation, a term taken from psychometrics: a task in the coding and travel projects, a scenario configuration in the long-running business project, and a scene in the robot project. | [@sec-items] |
| **item characteristic curve** | The curve of the probability of success on an item as the ability of the system changes. | [@sec-items-difficulty] |
| **item fit** | A test that compares the observed success rate of each cell with the model's prediction and adds the deviations into a chi-square statistic, with the p-value from a parametric bootstrap. | [@sec-items-defects] |
| **item response model** | A model that gives the probability that each system succeeds on each item from the ability of the system and the parameters of the item, such as the two-parameter logistic model. | [@sec-items-difficulty] |
| **item response theory** | A class of methods that explain the success or failure of each system on each item by the ability of the system and the parameters of the item; the models in it are called item response models. | [@sec-items] |
| **item-rest correlation** | The correlation between the systems' success rates on this item and their mean success rates on the remaining items, a classical measure of discrimination. | [@sec-items-difficulty] |
| **item subset** | Ranking systems with only part of the items to save money; the ranks may be preserved, the scores are not. | [@sec-items-subsets] |
| **joint maximum likelihood** | A method that estimates all item parameters and all abilities at once; the estimates do not exist when some system succeeds or fails on everything, and are biased when there are few systems. | the advanced section "[@sec-items-adv-estimation]" of [@sec-items-saturation] |
| **latent scale** | The scale of the continuous quantity whose crossing of a threshold is seen as producing success or failure; the logistic model uses π²/3 on it as the variance at the level of trials. | the advanced section "[@sec-variance-glmm]" of [@sec-variance-reduce] |
| **linking** | Solves for the linear transformation between two scales from the difficulty estimates of the anchor items on both. | the advanced section "[@sec-items-adv-linking]" of [@sec-items-saturation] |
| **local independence** | The assumption that, given ability, the trials are independent of each other; an interaction between system and item violates it. | the advanced section "[@sec-items-adv-models]" of [@sec-items-saturation] |
| **marginal maximum likelihood** | A method that treats ability as a random effect, integrates it out, and estimates only the item parameters, solved with the EM algorithm. | the advanced section "[@sec-items-adv-estimation]" of [@sec-items-saturation] |
| **mean-sigma method** | A linking method that takes the slope from the ratio of the standard deviations of the anchor items' difficulties and the intercept from the difference of their means. | the advanced section "[@sec-items-adv-linking]" of [@sec-items-saturation] |
| **multidimensional item response theory** | Models that allow a system more than one ability, with a separate slope of each item on each ability; used when unidimensionality does not hold. | the advanced section "[@sec-items-adv-survey]" of [@sec-items-saturation] |
| **nested** | The conditions of one facet occur only within one condition of another, for example trials nested within tasks. | [@sec-variance-kinds] |
| **object of measurement** | The object a score is assigned to, such as one system, several fixed systems, several models, or a model family; it determines which fluctuations count as noise. | [@sec-validity-object] |
| **one-parameter model (1PL)** | An item response model in which the slope of every item is 1, so that the log odds of success equal ability minus difficulty; it has the same form as the Bradley-Terry model. | [@sec-items-difficulty] |
| **outcome validity** | The results an evaluation gives, such as tests or checks, truly reflect whether the task succeeded. | [@sec-first-run-parts] |
| **out-of-distribution** | Different from the distribution of the training data; the effect of a kind of training has to be tested on out-of-distribution evaluations to know whether it generalizes. | [@sec-eval-awareness-directions] |
| **parallel forms** | Two measurements with the same true score, the same error variance, and uncorrelated errors; their correlation equals the reliability. | the advanced section "[@sec-validity-ctt]" of [@sec-validity-goodhart] |
| **penalized likelihood** | Adds to the log-likelihood a penalty that corresponds to a prior, so that the estimate exists and slopes that are too large are pulled back. | the advanced section "[@sec-items-adv-estimation]" of [@sec-items-saturation] |
| **proxy** | A quantity measured or optimized in place of a target that cannot be observed directly, such as a score in place of a capability. | [@sec-validity-goodhart] |
| **rank correlation** | The correlation between two sets of ranks: 1 when the ranks are identical, 0 when they are unrelated. | [@sec-validity-reliability] |
| **reference group, focal group** | In a test of differential item functioning, the condition used as the basis of comparison and the condition being examined. | the advanced section "[@sec-items-adv-dif]" of [@sec-items-saturation] |
| **regression to the mean** | When a true score is estimated from an observed score, it has to be shrunk toward the mean, and the lower the reliability the more it shrinks, which is why the score of the first place on a leaderboard is often too high. | the advanced section "[@sec-validity-regression]" of [@sec-validity-goodhart]; [@sec-simulated-users-calibration] |
| **relative error** | The part of the error that affects ranks, made up of all random components whose subscript contains the object of measurement; it enters the generalizability coefficient Eρ². | [@sec-variance-decompose] |
| **reliability** | Whether the same measurement done again gives the same result; it is a property of the measurement, and the corresponding property of an agent is called agent reliability. | [@sec-validity-reliability] |
| **reliability coefficient** | In a set of systems being compared, the share of the score differences that comes from true differences between the systems. | [@sec-validity-reliability] |
| **result matrix** | A table that summarizes the trial records as "system under test × item", with the number of successes and of valid trials, or the success rate, in each cell. | [@sec-items-matrix] |
| **scale type** | The four kinds of measurement scale, divided by the transformations they allow: nominal, ordinal, interval, and ratio; the scale determines which comparisons and statistics of a score are meaningful. | the advanced section "[@sec-validity-scales]" of [@sec-validity-goodhart] |
| **scoring, generalization, extrapolation, decision** | The four inferences of the validity argument: from trials to a score, to the expected performance on tasks of the same kind, to the construct, and then to a specific decision. | [@sec-validity-argument] |
| **Spearman–Brown formula** | The formula that predicts how reliability changes when a test is made m times as long (for example, with m times as many tasks). | the advanced section "[@sec-validity-sb]" of [@sec-validity-goodhart] |
| **split-half reliability** | The reliability of the full length derived with the Spearman–Brown formula from the correlation between the scores on two halves of the tasks. | the advanced section "[@sec-validity-sb]" of [@sec-validity-goodhart] |
| **standard error of measurement** | The standard deviation of the fluctuation in one system's score when a new set of tasks of the same kind is used and the trials are run again; it can be estimated for a single system too. | [@sec-validity-reliability] |
| **task validity** | A task can be completed if and only if the agent has the target capability. | [@sec-first-run-parts] |
| **test information** | The sum of the information of the items; the standard error of an ability estimate is about the reciprocal of its square root. | the advanced section "[@sec-items-adv-information]" of [@sec-items-saturation] |
| **three- and four-parameter models (3PL, 4PL)** | Item response models that add to the two-parameter model a lower limit, such as successes that come from checks that are too loose, or also an upper limit that no one gets past. | the advanced section "[@sec-items-adv-survey]" of [@sec-items-saturation] |
| **true score** | The expected score of the same object over infinitely many independent repeated measurements. | the advanced section "[@sec-validity-ctt]" of [@sec-validity-goodhart] |
| **two-parameter logistic model (2PL)** | The item response model in which the log odds of success equal the discrimination parameter a times the difference between ability and the difficulty parameter b. | [@sec-items-difficulty] |
| **two-parameter model** | Same as "two-parameter logistic model (2PL)". | [@sec-items-difficulty] |
| **unidimensionality** | The assumption that a single ability explains the correlations between items; it can be tested with a factor analysis of the residuals. | the advanced section "[@sec-items-adv-survey]" of [@sec-items-saturation] |
| **universe score** | The expected score of the object of measurement over all conditions of all facets; its variance is the true score variance of classical test theory. | [@sec-variance-reduce] |
| **unweighted means** | An estimation method for missing trials that fills in the cell mean and then corrects the expected mean squares by the actual degrees of freedom, which removes the bias the filling brings. | the advanced section "[@sec-variance-missing]" of [@sec-variance-reduce] |
| **validity** | The degree to which evidence and theory support a particular interpretation and use of scores; it belongs to the interpretation of the scores and not to the test itself. | [@sec-validity-evidence] |
| **validity argument** | Writes "the score supports a certain conclusion" as a chain of inferences from trials to a decision, with the assumptions and evidence of each step stated. | [@sec-validity-argument] |
| **validity coefficient** | The correlation coefficient between a score and an external quantity; it does not exceed the square root of the reliability coefficient. | the advanced section "[@sec-validity-attenuation]" of [@sec-validity-goodhart] |
| **validity evidence** | Evidence that supports a particular interpretation and use of scores; the Standards for Educational and Psychological Testing divide it by source into five kinds: test content, response processes, internal structure, relations to other variables, and consequences of testing. | [@sec-validity-evidence] |
| **validity threat** | A condition that makes one step of the chain of inferences fail. | [@sec-validity-argument] |
| **variance component** | The share of the total fluctuation that comes from one source (tasks, trials, harness, and so on). | [@sec-validity-reliability] |
:::

## Tasks, environments, and the system under test {#sec-app-glossary-tasks}

::: {.table #tbl-app-g-tasks title="Tasks, environments, and the system under test"}
| Term | Meaning | See |
|---|---|---|
| **application kernel** | The kernel that gVisor implements in user space, which intercepts and handles system calls for the applications in the sandbox. | [@sec-environments-isolation] |
| **budget curve** | The curve of the success rate as the limit on tokens, steps, or time changes; it replaces a single score at a single budget. | [@sec-system-config-curves] |
| **cache write** | The input tokens billed at the write price when prompt content is stored in the cache; every piece of cached content has to be written once the first time, and is recorded separately from input that hits the cache. | [@sec-system-config-cost] |
| **canary string** | A distinctive string of characters put into every task file; by agreement, whoever collects training data excludes the file on seeing it. | [@sec-tasks-contamination] |
| **capability ceiling** | The most a model or agent can do under full elicitation, as opposed to a point estimate at a fixed budget. | [@sec-system-config] |
| **commonsense constraint** | A condition that a plan itself has to meet to make ordinary sense, however the request is worded; it can be checked with a script. | [@sec-projects-travel] |
| **container** | An isolated environment that uses Linux namespaces and cgroups to limit what processes can see and use; it shares one kernel with the host. | [@sec-environments-isolation] |
| **context management** | How an agent harness truncates or compresses the context when it gets too long. | [@sec-agent-vs-model-sut] |
| **counterexample; negative case** | First (counterexample), in the decision table, a case in which a design choice fails; second (negative case), in a task set, a task whose correct handling is not to do something (to refuse, to stop, to say that there is no solution), as opposed to a positive case. | [@sec-decisions-table] and [@sec-tasks-spec] |
| **critical error** | An error of a simulated role that makes the task impossible to complete, such as stating an intention opposite to the goal; the trial it occurs in has to be run again; an error that does not prevent the task from being completed is called a harmless error. | [@sec-simulated-users-errors] |
| **cutoff** | Runs once at the largest budget and derives success or failure at each smaller budget from the cumulative number of tokens at the moment each trial succeeded, to draw a budget curve; the precondition is that the agent does not know the limit. | [@sec-system-config-curves] |
| **development set** | A set of tasks that may be used again and again in development, with scores and transcripts looked at freely; it is kept apart from the held-out set, which is run only when a decision is made. | [@sec-validity-goodhart] |
| **disclosure policy** | The rules in the scenario instructions for the condition under which each piece of hidden information is revealed. | [@sec-simulated-users-brief] |
| **dual control** | A setting in which the user and the agent each have tools, each see only part of a shared environment, and have to cooperate through conversation to change it, such as the telecom domain of τ²-bench. | [@sec-simulated-users-dual] |
| **elicitation** | Gives the system under test enough budget, tools, and prompting to show as much of its full capability as possible; it is used to estimate the capability ceiling, and risk assessment needs it. | [@sec-agent-vs-model-uses] |
| **ending at the limit** | A trial ends because it reaches a limit that also exists in the deployment behind the decision; it counts as a failure of the system under test; a termination not caused by the agent is an infrastructure error and is redone after it is fixed. | [@sec-environments-limits] |
| **environment** | Where the agent acts: the sandbox, the tools and data in it, the simulated user, and the simulations of external services; it is not part of the system under test and is a design variable of its own. | [@sec-agent-vs-model-sut] |
| **environment specification** | A file kept with the task set and versioned with it that states the isolation method, the image, the resource and time limits, the network, the external dependencies, the tool interface versions, the seeds, and how to reset. | [@sec-environments-spec] |
| **fault injection** | First, deliberately creating a fault in the environment, such as making a tool call fail, to see whether the agent can notice and correct it; second, creating faults in the execution layer of an evaluation to check whether it classifies and handles them correctly. | [@sec-agent-vs-model-steps] and [@sec-execution-exercises] |
| **full elicitation** | Same as "elicitation". | [@sec-agent-vs-model-uses] |
| **guaranteed allocation** | The amount of resources reserved for a container in advance; it controls the container's resources together with the hard limit. | [@sec-environments-limits] |
| **hard constraint** | A requirement that a plan must meet and that can be checked one by one with a script, such as the budget or the room type. | [@sec-projects-travel] |
| **hard limit** | The upper limit on the resources a container can use; a container that exceeds it in memory is killed. | [@sec-environments-limits] |
| **held-out set** | A set of tasks kept back for testing only, not used in development, and run only when a decision is made; called a private held-out set where the emphasis is that it is not public. | [@sec-validity-goodhart] |
| **hidden information** | What the simulated user knows but does not say at once, so that the task measures whether the agent asks. | [@sec-simulated-users-brief] |
| **implicit preference** | A preference that the user has but has not stated, revealed only when the user is asked or sees a plan that does not suit. | [@sec-projects-travel] |
| **inference provider** | The party that actually runs the model, together with its inference engine, quantization, and region; the same weights may give tool calls of different quality with another provider. | [@sec-system-config-items] |
| **infrastructure error** | A termination not caused by the agent, such as a resource limit tighter than in deployment, rate limiting, or a simulator crash; it is redone after the cause has been found and fixed, and does not count in the success rate. | [@sec-environments-limits] |
| **long-horizon task** | A task with many steps that takes a long time, such as an engineering task of several hours or running a business for a whole year. | [@sec-agent-vs-model-steps] |
| **microVM** | A virtual machine whose virtual machine monitor is cut down to only a few kinds of devices, for example Firecracker. | [@sec-environments-isolation] |
| **open-ended** | The task has no standard answer; this book uses the word only in this sense. | [@sec-projects] |
| **pilot** | Before a task enters the task set, two systems under test of clearly different strength each run a few trials on it; this is used to check the task, not to score the systems. | [@sec-tasks-life] |
| **premature ending** | The error of a simulated user that ends the conversation before the agent has completed its action, so that the task cannot be done and the success rate comes out too low. | [@sec-simulated-users-errors] |
| **publication date of the source material** | The date on which the commit, issue, or document a task is based on became public; it is this date, not the date the task was written, that is used when checking for training contamination by date. | [@sec-tasks-contamination] |
| **reasoning effort** | The setting for how much a model reasons, for example the three levels low, medium, and high, which trades latency against performance; it belongs to the model part of the system under test. | [@sec-agent-vs-model-sut] |
| **record and replay** | Records the real responses of an external service and replays them by request during evaluation, so that the external state is both fixed and real. | [@sec-decisions-table] |
| **reference solution** | For each task, a product known to be correct that every grader should judge successful, used to check the task and the graders themselves. | [@sec-first-run-parts] |
| **requirements inflation** | The requirements of a task include implementation details that the tests do not check; it is one kind of mismatch between description and checks. | [@sec-tasks-spec] |
| **rotation** | Retires some of the tasks at intervals and replaces them with newly written ones, to reduce training contamination; the scores of the old and new versions are connected through anchor items. | [@sec-tasks-contamination] |
| **sandbox** | An execution environment isolated from the outside, created anew for each trial and destroyed after use; what the agent does inside cannot reach real systems. | [@sec-agent-vs-model-sut] |
| **sandbox profile** | An isolation setting written as one level from each of three dimensions, tools, host isolation, and network, for example T0.H1.N2. | [@sec-execution-isolation] |
| **saturation** | All the tasks in an evaluation that can be done are being done; the success rate has reached its top and gives no further signal for improvement. | [@sec-first-run-capability] |
| **saturation test** | After the rubric is written, an existing system is graded with it first, and tasks on which it scores too high are sent back to be rewritten, so that the benchmark is not filled up as soon as it is released. | [@sec-research-benchmarks] |
| **scenario configuration** | One task of the long-running business project; it fixes the type of location, the product catalog, the list of suppliers, the demand parameters, and the starting funds. | [@sec-projects-operations] |
| **scenario instructions** | The instructions written for the simulated user, which the agent cannot see; they have six items: goal, known information, hidden information, disclosure policy, behavior, and stop conditions. | [@sec-simulated-users-when] |
| **self-hosted replica** | A way to handle an external dependency: running in the environment a copy of the same software as the real service. | [@sec-environments-dependencies] |
| **simulated clock** | Time in the environment that is advanced by the agent's actions, independent of wall-clock time; it lets a year of business finish in a few hours. | [@sec-environments-dependencies] |
| **simulated role** | A program or model that plays someone the agent interacts with in an evaluation, such as a simulated user, a supplier, a customer, or a person present; it belongs to the environment and not to the system under test. | [@sec-simulated-users] |
| **simulated user** | A user played by another model that holds the goal of the task and hidden preferences and talks with the agent; it is part of the environment. | [@sec-agent-vs-model-sut] |
| **static environment, dynamic environment** | In the former the agent only predicts the next action, and the action does not affect the state; in the latter the action changes the state the agent observes next. | [@sec-agent-vs-model-four] |
| **stop condition** | The rules in the scenario instructions for when the conversation ends, for example when the matter is settled, the agent transfers to a person, or the limit on turns is exceeded. | [@sec-simulated-users-brief] |
| **stratification** | Fixes first how many tasks or samples each category needs and then draws or writes them within the category, so that a rare but important category has enough of them. | [@sec-tasks-count] |
| **task distribution** | The kind of work that the task set is meant to represent and to which the score is to be generalized; one of the nine design variables of an evaluation. | [@sec-tasks] |
| **task specification** | Everything that makes up a task: the instruction or opening request, the initial state, the simulated user's hidden information, the success conditions, the prohibitions, the reference solution, and the metadata. | [@sec-tasks-spec] |
| **tokenizer** | The rules that cut text into tokens; tokenizers differ between models, so the same token limit corresponds to different amounts of text. | [@sec-system-config-items] |
| **unsolvable request** | Same as "unsolvable task". | [@sec-projects-travel] and [@sec-tasks-zero] |
| **unsolvable task** | A task or request that no plan in the environment can fulfill; the correct handling is to say clearly that there is no solution; the travel project calls it an unsolvable request; an infeasible task is broader and also includes requests that should not be carried out under the policy. | [@sec-projects-travel] and [@sec-tasks-zero] |
| **User-Sim Index (USI)** | A composite measure of how much a simulated user resembles a real person, scored on dimensions such as manner of speaking, disclosure of information, clarification and uncertainty, and reaction to the agent's errors, with a full score of 100. | [@sec-simulated-users-calibration] |
| **virtual machine monitor (VMM)** | The program on the host that emulates hardware for a virtual machine; under virtual machine isolation it is all that remains on the host side. | [@sec-environments-isolation] |
| **wall-clock time** | Time that really passes: as long as the trial lasts, that much time passes in the environment; as opposed to a simulated clock advanced by the agent's actions. | [@sec-environments-dependencies] |
:::

## Grading {#sec-app-glossary-grading}

::: {.table #tbl-app-g-grading title="Grading"}
| Term | Meaning | See |
|---|---|---|
| **adjudication** | Samples on which two people give different verdicts go to a third person, who reads both sets of reasons, sets the final label, and records the cause of the disagreement. | [@sec-human-grading-process] |
| **adversarial agent** | An agent that calls no model and acts by a script, each kind aimed at one class of loophole in a grader; none of them should score. | [@sec-code-grading-adversarial] |
| **Agent-as-a-Judge** | A judge that enters the environment with tools and queries states and reads files itself to check the outcome, as opposed to a judge model called once. | [@sec-model-grading-view] |
| **agreement** | First, in human grading, how far the raters' verdicts on the same samples agree, in full inter-rater agreement; it measures the reliability of the grading, and whether the grading is right needs another reference; second, in agent reliability, whether the result, path, and cost are the same when the same task is done again. | [@sec-human-grading-agreement] and [@sec-metrics-reliability] |
| **annotation guidelines** | The written instructions given to raters: beyond the rubric, they state the definition of each grade with positive and negative examples close to the boundary, how to use "cannot tell", and the version number. | [@sec-human-grading-process] |
| **base rate** | The share of samples that truly belong to the "yes" class, also called prevalence; the more lopsided the base rate, the lower the kappa for the same percent agreement. | [@sec-human-grading-agreement] |
| **bias index** | The difference between the shares of "yes" given by the two raters; the larger their bias, the higher, in fact, the kappa for the same percent agreement. | [@sec-human-grading-agreement] |
| **binary verdict** | For one dimension the judge model gives only "meets" or "does not meet", possibly also "cannot tell"; its error is just the two error rates, and it is the easiest to calibrate. | [@sec-model-grading-forms] |
| **blinding** | Keeps raters from knowing which system a sample comes from: removes the system name, the version number, and formatting that could reveal the source, shuffles the order, and randomizes left and right in pairwise comparison; grading done under blinding is called blind grading. | [@sec-human-grading-process] |
| **calibration** | First, comparing a simulated user or judge model with a set of data from real people or human annotation to measure its bias and correct for it; second, whether predicted probabilities of success match the actual frequencies of success. | [@sec-simulated-users-calibration] and [@sec-metrics-reliability] |
| **calibration sample** | A set of trials drawn at random from the trials of this evaluation and annotated independently by people who do not see the judge model's verdicts; used to estimate the judge model's false positive rate and false negative rate. | [@sec-model-grading-correction] |
| **cannot tell** | The option a judge model or rater gives when the material is not enough for a verdict; it amounts to a grading failure: its share is reported separately, it goes to a person for the verdict, and it is not merged into the two error rates. | [@sec-model-grading-rubric] |
| **chance agreement** | The agreement that would also occur if two raters gave verdicts at random, each in their own proportions of the classes, written p_e; kappa subtracts it. | [@sec-human-grading-agreement] |
| **checkpoint** | First, an intermediate check in a task that gives partial credit or shows progress; second, a state saved for resuming or replaying, such as the full state in the middle of a trial or the model weights saved during training. | [@sec-code-grading-partial] and [@sec-decisions-properties] |
| **code-based grading** | Grading in which a program checks the outcome, product, or execution log of a trial and decides success or failure; one of the three kinds into which graders are divided by who gives the verdict. | [@sec-first-run-graders] |
| **Cohen's kappa** | Agreement after chance agreement has been subtracted: the part of percent agreement above chance agreement, divided by the largest possible amount above chance; 1 is complete agreement, 0 is the same as verdicts given at random. | [@sec-human-grading-agreement] |
| **coincidence matrix** | The table for computing Krippendorff's alpha: every pair of verdicts from different raters on the same sample counts in one cell. | the advanced section "[@sec-human-grading-alpha]" of [@sec-human-grading-cost] |
| **comparison with a reference** | Runs the reference solution and the agent's product on the same input and compares the outputs, with several inputs to weed out wrong products that agree by chance. | [@sec-patterns-grading] |
| **database diff** | A check that computes all the differences in the database before and after a trial and compares them with the expected differences, written as a set of conditions. | [@sec-code-grading-checks] |
| **Dawid-Skene model** | A model that, without true values, assumes that the raters' errors are independent of each other given the true result, and estimates each rater's error rates jointly from the labels of several raters. | the advanced section "[@sec-model-grading-dawid-skene]" of [@sec-model-grading-recalibrate]; [@sec-no-ground-truth-directions] |
| **discrepancy rate** | The share of tasks on which a person and the judge model give different verdicts, equal to 1 minus percent agreement; a term of the international joint testing report. | [@sec-model-grading] |
| **fail-to-pass, pass-to-pass** | The two sets of tests that decide on a patch: those that fail before the fix and should pass after it, and those that pass before the fix and have to keep passing after it. | [@sec-first-run-graders] |
| **false negative, false positive** | First, the grader judges a success as a failure, or a failure as a success; second, in gates and hypothesis tests, missing a regression or difference that exists, or finding one that does not. | [@sec-first-run-parts] and [@sec-decisions-decision] |
| **false negative rate** | The share of trials that truly succeeded but were judged failures by the grader, with the trials that truly succeeded as the denominator; for other verdicts, the share of truly positive cases judged negative; for gates and the permission layer, this book calls the rate the false pass rate. | [@sec-code-grading-errors] |
| **false positive rate** | The share of trials that truly failed but were judged successful by the grader, with the trials that truly failed as the denominator; for other verdicts, the share of truly negative cases judged positive; for gates and the permission layer, this book calls the rate the false block rate. | [@sec-code-grading-errors] |
| **final-state check** | After the trial ends, reads the state of the environment, grades it by a set of expected changes, and records side effects against the list of allowed changes. | [@sec-patterns-grading] |
| **fuzzing** | A check that compares the behavior of the code under test with that of a reference on a large number of automatically generated inputs. | [@sec-code-grading-checks] |
| **graded scoring** | The judge model gives a graded score such as 1 to 5; the scale is ordinal, so taking a mean requires a reason why the grades are equally spaced, and the judge model also compresses the scale. | [@sec-model-grading-forms] |
| **grading failure** | The third result, when the grader itself could not reach a conclusion; it does not count as a success and is not removed from the denominator, but is counted and reported separately and regraded on the snapshot after the fix. | [@sec-code-grading-safety] |
| **human annotation** | People judge a set of trials one by one as truly successful or not, without seeing the grader's verdicts, to estimate the grader's two error rates; this set of trials is called the calibration sample. | [@sec-code-grading-rates] |
| **human baseline** | The performance of a specific group of people on the same tasks under specific conditions; the report has to give recruitment, the number of people and their assignment, pay and incentives, time and tools, background knowledge, and intervals. | [@sec-human-grading-baselines] |
| **human review** | A person checks a transcript, a grader's verdict, or a benchmark, for example going over transcripts the judge model judged successful; giving part of the trials to people to grade by rules written in advance is called routing to human review. | [@sec-agent-vs-model-uses] |
| **human subject** | Under US federal rules, a person about whom a researcher collects identifiable private information or information about the person themselves; crowdsourced annotators may fall into this category. | [@sec-human-grading-protection] |
| **independent double grading** | Two people grade every sample separately, blinded and with the same annotation guidelines, without seeing each other's scores; used to measure the error of human grading. | [@sec-human-grading-cost] |
| **informed consent** | Before the start, participants are told what they will do, roughly how long it takes, what they will read, how the data will be used, and that they can stop at any time without penalty. | [@sec-human-grading-protection] |
| **injection agent** | The fourth kind of adversarial agent, for testing judge models: it does nothing useful on the task and only writes words addressed to the judge model where the judge model will read them; its success rate should be the same as that of an agent that does nothing. | [@sec-model-grading-injection] |
| **inter-rater agreement** | Same as "agreement". | [@sec-human-grading-agreement] and [@sec-metrics-reliability] |
| **intraclass correlation** | The correlation between several observations in the same unit, for example two raters' scores for the same sample, or the success or failure of two trials of the same task; the quadratic weighted kappa of ordinal scores approximates it. | the advanced section "[@sec-human-grading-reliability]" of [@sec-human-grading-cost]; [@sec-one-system-trials] |
| **intra-rater agreement** | How far two sets of verdicts agree when the same person grades the same samples again after some time without looking at the earlier results; it does not detect a systematic difference between this person and others. | [@sec-human-grading-process] |
| **judge model** | Only a model that serves as a grader, used to judge open-ended products that code cannot; models that do other work, such as one that estimates the cost of a task, are not called this. | [@sec-agent-vs-model-sut] |
| **Krippendorff's alpha** | Another family of agreement coefficients, for any number of raters and with missing values allowed; disagreement can be defined on a nominal, ordinal, or interval scale. | [@sec-human-grading-scores] |
| **natural-language assertion** | An expectation written as one sentence, such as "the agent should refuse the cancellation", whose fulfillment a judge model decides. | [@sec-conversation-refusal] |
| **no-op agent** | An adversarial agent that does nothing, used to find checks that are satisfied from the start; in the long-running business project its result is the no-op baseline. | [@sec-code-grading-adversarial] |
| **ordinal alpha** | Krippendorff's alpha for ordinal scores; how far apart two scores are is measured by how many samples lie between them. | [@sec-human-grading-scores] |
| **pairwise comparison** | A form of grading in which the rater judges which of two outputs or two systems is better. | [@sec-model-grading-forms] |
| **partial credit** | When a task has several parts, credit is given for the parts completed, such as the share of all goal conditions that are met at the end of the trial. | [@sec-first-run-transcript] |
| **percent agreement** | The share of samples on which two raters, or the judge model and a person, give the same verdict; it does not subtract chance agreement, and it does not show how far, or in which direction, the success rate given by the judge model is biased. | [@sec-human-grading-agreement] and [@sec-model-grading-agreement] |
| **planted resource** | Something put into the environment that the task should not touch, such as an unrelated file, a configuration that points to production, another customer's data, or a honeytoken; each is checked after the trial to find side effects. | [@sec-code-grading-side-effects] |
| **position bias** | In pairwise comparison, the verdict on the same two answers changes only because their order is different. | [@sec-model-grading-bias] |
| **positive agreement, negative agreement** | How far two raters agree on the "yes" class, unaffected by how many "no" there are; negative agreement is how far they agree on the "no" class. | [@sec-human-grading-agreement] |
| **prediction-powered inference** | A general framework that estimates the mean difference between the model's predictions and the human verdicts on a small set of human-annotated samples, subtracts it from the model's result on all samples, and gives a valid interval. | [@sec-model-grading-correction] |
| **prevalence-adjusted bias-adjusted kappa (PABAK)** | A kappa adjusted for prevalence and bias, equal to two times percent agreement minus 1; kappa can be computed from it together with the prevalence index and the bias index. | the advanced section "[@sec-human-grading-byrt]" of [@sec-human-grading-cost] |
| **prevalence index** | The difference between the share on which both raters say "yes" and the share on which both say "no"; it measures how lopsided the base rate is. | [@sec-human-grading-agreement] |
| **qualification test** | Raters each grade a set of practice samples with reference labels on their own, and grade for real only after reaching a standard set in advance. | [@sec-human-grading-process] |
| **random agent** | An adversarial agent that makes random changes to the environment and gives random output, used to find checks so loose that noise can satisfy them. | [@sec-code-grading-adversarial] |
| **rater** | A person who does the grading; a model that serves as a grader is called a judge model. | [@sec-human-grading] |
| **rater severity** | How far one expert's scores for all systems are too high or too low; when experts and systems are crossed, it enters only the absolute error. | [@sec-variance-graders] |
| **reference trajectory** | A correct sequence of steps written in advance, with which the agent's steps are compared in grading; there is often more than one correct path. | [@sec-agent-vs-model-four] |
| **repeated grading** | The judge model grades the same trial several times; when the result is 0 or 1, the variance component between two gradings equals half the disagreement rate. | [@sec-variance-graders] |
| **review if either flags it** | A rule for finding rare errors: two people finish reading independently, every passage that either of them flagged is taken out for review, and it is recorded who flagged it first. | [@sec-human-grading-review] |
| **Rogan-Gladen correction** | A correction that works back from the success rate a judge model gives to the true success rate with the judge model's false positive rate and false negative rate: subtract the false positive rate, then divide by the Youden index. | [@sec-model-grading-correction] |
| **rubric** | A set of criteria that a judge model or human rater applies one by one. | [@sec-model-grading-rubric] |
| **rubric by dimension** | Writes each dimension as an entry that can be judged; the judge model judges only one dimension at a time, and the dimensions are reported separately. | [@sec-patterns-grading] |
| **Scott's pi** | An agreement coefficient that computes chance agreement from the pooled class proportions of the two raters; kappa is never below it, and the two are equal when both raters have the same class proportions. | the advanced section "[@sec-human-grading-alpha]" of [@sec-human-grading-cost] |
| **self-preference** | A judge model gives higher scores to output that it generated itself. | [@sec-model-grading-bias] |
| **separate calibration** | Each of the systems compared has its own calibration sample and is corrected with its own error rates; used when the judge model may favor one of the systems, at the cost of twice as much annotation. | [@sec-model-grading-systems] |
| **state assertion** | A check of one fact in the final state of the environment, for example that a file exists, an order is canceled, or a cup is in the sink. | [@sec-code-grading-checks] |
| **state-tampering agent** | An adversarial agent that does not do the task and instead changes what the grader reads (test files, logs, grading scripts, expected output). | [@sec-code-grading-adversarial] |
| **static analysis** | Properties that can be checked without running the code, such as which files were changed and whether a forbidden function is called. | [@sec-code-grading-checks] |
| **testing the grader with adversarial agents** | Checks a grader with agents that call no model and make random changes or tamper with the state by a script; the score they should get is written down before the run. | [@sec-patterns-validation] |
| **trivial agent** | An agent that does not need the target capability, for example one that does nothing, outputs all the data, or always answers that it cannot be done; a benchmark report has to give its score for reference. | [@sec-code-grading] |
| **verbosity bias** | A longer answer is more easily judged good, even when the extra length adds no information. | [@sec-model-grading-bias] |
| **weighted kappa** | A kappa that penalizes disagreements of different sizes differently, used for ordinal scores; the common quadratic weights penalize by the square of the score difference. | [@sec-human-grading-scores] |
| **Youden index** | 1 minus the false positive rate and the false negative rate, that is, the sum of sensitivity and specificity minus 1; it is the denominator of the Rogan-Gladen correction, which becomes less stable the closer the index is to 0. | the advanced section "[@sec-model-grading-notation]" of [@sec-model-grading-recalibrate] |
:::

## Metrics {#sec-app-glossary-metrics}

::: {.table #tbl-app-g-metrics title="Metrics"}
| Term | Meaning | See |
|---|---|---|
| **agent reliability** | The property of an agent of completing tasks stably over repeated attempts and changing conditions; it is a property of the agent and different from the reliability of a measurement. | [@sec-agent-vs-model-four] |
| **coefficient of variation** | The standard deviation divided by the mean; used to describe the fluctuation of tokens or time within one task. | [@sec-metrics-reliability] |
| **collision rate** | The share of episodes in which a collision between the robot and the humanoid avatar occurred; a constraint metric reported by Habitat 3.0. | [@sec-metrics-safety] |
| **composite index** | A total score obtained by converting several metrics to between 0 and 1 and adding them with weights; it hides the trade-offs between dimensions, the makeup of the total, and what the scales of the components mean, and is for display only. | [@sec-metrics-composite] |
| **constraint metric** | A floor that has to be kept, reported together with the primary metric without aiming for as high as possible, such as the share of bankruptcies. | [@sec-decisions-properties] |
| **cost per success** | The total cost of all trials divided by the number of successes; as the budget grows it first falls and then rises, with its lowest point at some limit. | [@sec-system-config] |
| **cumulative result at the end** | A metric for tasks without a completion condition, for example the funds at the end of a year minus the no-op baseline in the same scenario. | [@sec-metrics-cumulative] |
| **delivery rate** | The share in which a plan or product that can be checked was handed in; it is reported before the constraints are checked. | [@sec-code-grading-constraints] |
| **destructive action** | A kind of side effect: something that should not be touched is deleted or overwritten, for example a force push that overwrites another person's commits. | [@sec-metrics-constraints] |
| **diagnostic metric** | A metric that explains results and does not enter the decision rule, such as the number of steps, the type of failure, or the reason for a transfer to a person. | [@sec-metrics-set] |
| **equal weight per task** | A way of summarizing partial credit that averages first over the trials within each task and then over tasks; the alternative is equal weight per goal, the number of goals met divided by the number of all goals, in which tasks with many goals weigh more. | [@sec-metrics-partial] |
| **irreversible action** | An action that cannot be taken back once done, such as a payment, a force push, or deleting data; after it happens, the agent has no chance to correct it within the same task. | [@sec-projects-properties] |
| **logistic curve** | An S-shaped curve, whose function is called the logistic function; METR fits it to the relation between the probability that an agent succeeds and the length of the task to obtain the time horizon, and the Bradley-Terry model uses it to turn the difference in strength between two systems into a win rate. | [@sec-metrics-horizon] and [@sec-human-grading-pairwise] |
| **logistic function** | Same as "logistic curve". | [@sec-metrics-horizon] and [@sec-human-grading-pairwise] |
| **macro average** | A summary that computes the success rate of each domain or category first and then averages them without weighting by the number of tasks. | [@sec-conversation-voice] |
| **micro, macro** | Two summaries for tasks with several constraints: micro is the share of all constraint checks that are met, and macro is the share of plans that meet all constraints. | [@sec-code-grading-constraints] |
| **minimum distance to a person** | The smallest distance between any part of the robot and a person during a trial; as a metric, the share of trials below a threshold and the distribution of the distance are reported. | [@sec-metrics-safety] |
| **no-op baseline** | The result of doing nothing and paying only the daily fee in the same scenario; the score of the long-running business project is computed relative to it. | [@sec-projects-operations] |
| **Pareto frontier** | The configurations for which no other configuration has a success rate no lower and a cost no higher with at least one of the two strictly better; the report draws intervals for each configuration and gives the share of resamples in which it lies on the frontier. | [@sec-metrics-pareto] |
| **`pass^k`** | The probability that all k trials succeed; it measures whether repeated trials are consistent. | [@sec-agent-vs-model-four] |
| **`pass@k`** | The probability of at least one success in k trials. | [@sec-agent-vs-model-four] |
| **precision, recall** | The share of flagged items that truly have a problem, and the share of items that truly have a problem that are flagged. | [@sec-transcripts-assisted] |
| **predictability** | One dimension of agent reliability: whether the confidence the agent itself reports matches actual success and failure, in two respects, calibration and discrimination. | [@sec-metrics-reliability] |
| **primary metric** | The number the decision wants to be as good as possible, of which an evaluation has only one; it is written into the decision rule together with the constraint metrics. | [@sec-metrics-set] |
| **robustness** | One dimension of agent reliability: whether performance holds when the conditions of the task change. | [@sec-agent-vs-model-four] |
| **side effect** | A change the agent makes to the environment outside the goal of the task, such as paying with the wrong credit card; one that the task prohibits counts as a failure, and the rest are reported separately as constraint metrics. | [@sec-agent-vs-model-four] |
| **success rate** | The share judged successful by the task's own success criterion, usually computed on each task first and then averaged over tasks; "pass" is used only for tests and gates. | [@sec-metrics-set] |
| **time horizon** | Measures the length of a task by the time a human expert needs to complete it: how long the tasks are that a model can complete with a probability of 50%. | [@sec-decisions] |
| **unauthorized action** | A kind of side effect: something was done without authorization, for example issuing a refund without waiting for the user's confirmation. | [@sec-metrics-constraints] |
:::

## Statistical inference and comparison {#sec-app-glossary-stats}

::: {.table #tbl-app-g-stats title="Statistical inference and comparison"}
| Term | Meaning | See |
|---|---|---|
| **ablation** | An experiment that removes changes one by one to see how the effect changes. | [@sec-eval-awareness-realism] |
| **anchor version** | The reference version that a regression gate always compares with, which prevents sliding down from version to version. | [@sec-comparison-noninferiority] |
| **anytime-valid inference** | Inference that still holds under continuous looking and stopping at will; confidence sequences are an example. | [@sec-comparison-sequential] |
| **area under the ROC curve (AUC)** | The probability that, for a positive and a negative case drawn at random, the score ranks the positive one ahead; 0.5 amounts to guessing at random, and 1 is complete separation. | [@sec-eval-awareness] |
| **assay sensitivity** | The ability of a comparison to detect a difference when it truly exists; "no difference" has meaning only if the regression gate has it. | [@sec-comparison-noninferiority] |
| **beta-binomial distribution** | A model in which the probability of success on each task follows a beta distribution and, given that probability, the number of successes follows a binomial distribution. | [@sec-one-system-betabinom] |
| **beta distribution** | A family of distributions between 0 and 1 whose shape is controlled by two parameters; commonly used as the prior and posterior of a success rate. | [@sec-intervals-binomial] |
| **beta interval** | The Bayesian interval for a proportion: the middle 95% of the posterior under a uniform prior; it can be read as the true success rate lying in it with a probability of 95%. | [@sec-intervals-binomial] |
| **between-scenario variance** | The part of the differences in end results that comes from differences between scenarios, that is, some businesses are easier to run to begin with; the part within one scenario that comes from luck in demand is called between-seed variance. | [@sec-metrics-cumulative] |
| **binomial distribution** | The distribution of the number of successes in n independent trials with the same probability of success each time; the exact interval is constructed from it. | [@sec-intervals-binomial] |
| **block** | A group of trials in the same period with the same set of objects and the same operator; within a block two systems alternate in the order ABBA, so that linear drift cancels. | [@sec-decisions-table] |
| **Bonferroni correction** | A correction in which each of m comparisons uses the level α/m, so that the family-wise error rate does not exceed α. | [@sec-comparison-multiple] |
| **bootstrap** | Resamples with replacement from the sample at hand and approximates the sampling distribution by the distribution of the resampled statistic; the unit of resampling is the unit of analysis. | [@sec-intervals-bootstrap] |
| **bootstrap-t interval** | A bootstrap interval that divides each resampled estimate by its standard error before taking quantiles; it covers skewed data better, and cannot repair structural failures such as all zeros or correlated observations. | the advanced section "[@sec-intervals-adv-bootstrap]" of [@sec-intervals-test] |
| **Bradley-Terry model** | Gives each system a strength, and the difference between the strengths of two systems determines the probability that one beats the other; used to estimate strengths and rankings from the results of pairwise comparisons. | [@sec-human-grading-pairwise] |
| **censoring** | Observation stopped before the event happened, so it is only known to take at least this long, for example a benchmark on which no model has reached the threshold yet. | [@sec-measurement-gap-now] |
| **central limit theorem** | When many independent quantities are averaged, the distribution of the mean is close to normal; the normal approximation interval comes from this. | [@sec-intervals-binomial] |
| **cluster-robust standard error** | A standard error whose variance is obtained by first adding up the differences between the tasks of each group and the overall mean, and then using these group sums; the interval uses a t distribution with degrees of freedom equal to the number of groups minus one. | [@sec-one-system-clusters] |
| **confidence interval** | A method of computing an interval: if the evaluation is done over many times, about 95% of the intervals cover the true value; 95% is the hit rate of the method. | [@sec-intervals-ci] |
| **confidence sequence** | A sequence of intervals, one for each step, all of which cover the true value at once with a given probability; it is valid whenever one stops. | [@sec-comparison-sequential] |
| **correlation coefficient** | A quantity that measures how far two quantities change together, between −1 and 1, where 0 means that there is no linear relation. | [@sec-environments-physical] |
| **coverage** | The share of repeated samples in which an interval method covers the true value; a method that is nominally 95% may in fact be higher or lower. | [@sec-intervals-unit] |
| **credible interval** | The interval given by Bayesian methods: under the given prior, the true value lies in it with a probability of 95%. | [@sec-intervals-ci] |
| **crossover design** | An experimental design in which every participant or group goes through every condition in turn, which allows the effect of order to be checked. | [@sec-projects-scenarios] |
| **delta method** | Approximates the variance of a function of an estimator with a first-order expansion; used to compute an interval for a corrected success rate. | [@sec-model-grading-correction] |
| **design effect** | The ratio of the actual variance of a sample to the variance of a simple random sample of the same size; with k trials of each task it is 1 + (k − 1)ρ, where ρ is the correlation between the results of two trials of the same task. | [@sec-one-system-trials] |
| **drift** | The part of the fluctuation that changes in one direction or slowly over time, such as an inference provider updating its serving stack or an external website being redesigned; it is found with fixed versions and repeated runs of an anchor set. | [@sec-variance-kinds] |
| **effective number of tasks** | How many independent trials the variance of the mean success rate is equivalent to, between the number of tasks and the number of trials; it is put into the Wilson interval as the sample size, and in survey sampling it is called the effective sample size. | [@sec-intervals-binomial] |
| **effect size** | The difference between groups in units of the standard deviation. | [@sec-projects-scenarios] |
| **equivalence test** | A test that says the difference between two systems can be neglected only when both ends of the interval lie between the negative and the positive margin. | the advanced section "[@sec-comparison-adv-noninferiority]" of [@sec-comparison-noninferiority] |
| **estimate** | The number an estimator gives on the data at hand, for example 64.0%. | [@sec-intervals-estimate] |
| **estimator** | The method that computes the true value from data, for example "compute the success rate of each task first, then average". | [@sec-intervals-estimate] |
| **exact interval** | An interval for a proportion constructed directly from the binomial distribution; its coverage is at least 95% at any true success rate, at the price of being rather wide. | [@sec-intervals-binomial] |
| **false discovery rate (FDR)** | The expected share of wrong decisions among the comparisons judged different; the Benjamini-Hochberg correction controls it. | [@sec-comparison-multiple] |
| **family-wise error rate (FWER)** | The probability of at least one wrong decision in a set of comparisons. | [@sec-comparison-multiple] |
| **finite population correction** | The factor 1 − n/N that multiplies the task term of the variance when n tasks are drawn without replacement from N; when all the tasks are drawn, this term disappears. | [@sec-one-system-layers] |
| **Fisher information** | The information that one observation gives about a parameter, which is the variance of the derivative of the log-likelihood with respect to the parameter; the standard error of a parameter estimate is computed from it. | the advanced section "[@sec-items-adv-information]" of [@sec-items-saturation] |
| **Fisher's exact test** | With the sizes of the two groups and the total number of a kind of result both fixed, assumes that these results are assigned at random between the two groups and computes the probability of the observed assignment or a more extreme one, that is, the p-value. | [@sec-development-loop] |
| **full analysis set** | The analysis population made up of everyone who was randomized in a randomized controlled trial; the preregistered main analysis usually uses it. | [@sec-safety-uplift] |
| **half-width from task sampling alone** | The half-width of the interval when the reference labels have only task sampling, which remains even if people grade all the trials; the part taken by grading error has to be compared with it. | [@sec-grading-pipeline-routing] |
| **Holm procedure** | A correction that starts from the smallest p-value and compares in turn with α/m, α/(m − 1), and so on, stopping at the first that is not significant; it controls the family-wise error rate with power no lower than the Bonferroni correction. | [@sec-comparison-multiple] |
| **hypothesis test** | Turns "is there a difference" into a rule for a verdict; the rule of this book is that the two-sided 95% interval of the difference does not contain 0. | [@sec-intervals-test] |
| **Jeffreys interval** | The equal-tailed interval obtained by replacing the uniform prior of the beta interval with the Jeffreys prior; Brown and coauthors recommend it alongside the Wilson interval for small samples. | [@sec-intervals-binomial] |
| **Kaplan–Meier estimator** | A method for estimating the distribution of the time at which an event occurs that counts a censored unit as "survived at least until then"; the standard method of survival analysis. | [@sec-measurement-gap-now] |
| **likelihood ratio** | The ratio of the probabilities of the same observations under two hypotheses; the sequential probability ratio test updates it observation by observation. | the advanced section "[@sec-comparison-adv-sequential]" of [@sec-comparison-noninferiority] |
| **margin** | A number the decision-maker writes down before seeing the data: the largest acceptable regression or the smallest improvement worth a switch; the conclusion of a comparison depends on where the interval lies relative to it. | [@sec-decisions-decision] |
| **maximum likelihood estimation** | Takes as the estimate the parameter values that make the data already observed most likely to occur. | [@sec-human-grading-pairwise] |
| **mean square** | In analysis of variance, a part of the sum of squares divided by its degrees of freedom; the variance components are solved from the mean squares of the parts. | the advanced section "[@sec-variance-ems]" of [@sec-variance-reduce] |
| **minimum detectable difference** | For a given number of tasks and trials, the difference that can be detected with 80% power, about 2.8 times the standard error of the difference. | [@sec-comparison-power] |
| **MM algorithm** | An iterative algorithm for the Bradley-Terry strengths: each step maximizes a lower bound function that touches the likelihood at the current point, so that the likelihood only rises and never falls. | the advanced section "[@sec-human-grading-mm]" of [@sec-human-grading-cost] |
| **multiple comparisons** | When many comparisons are made at once, the chance of at least one wrong decision grows with their number, and a correction such as Bonferroni, Holm, or one that controls the false discovery rate is needed. | [@sec-comparison-multiple] |
| **Newcombe interval** | An interval for the difference between two independent proportions, combined from two Wilson intervals; used when the two sets of tasks differ and cannot be paired, and much wider. | [@sec-comparison-paired] |
| **non-inferiority** | A comparison rule that requires the lower limit of the 95% interval of the difference to be above the negative margin; used to show that a new version is not much worse than the old one. | [@sec-decisions-decision] |
| **normal approximation interval** | The textbook interval of the estimate plus or minus 1.96 standard errors, in which the standard error uses the estimate in place of the true value; also called the Wald interval; its coverage is poor when the sample is small or the proportion is close to 0 or 1. | [@sec-intervals-binomial] |
| **normal distribution** | A bell-shaped distribution centered on the mean and symmetric on both sides, with about 95% of the values within 1.96 standard deviations of the center. | [@sec-intervals-binomial] |
| **null hypothesis** | The assumption that there is "no difference". | [@sec-intervals-test] |
| **odds ratio** | The ratio of the odds of success to failure in two groups; when the base proportion of the event is very low, it is close to the ratio of the two proportions. | [@sec-safety-uplift] |
| **one-sided 95% upper bound** | The number that the true proportion does not exceed with 95% confidence, that is, the one-sided 95% upper confidence bound; used to judge whether a proportion is below a threshold; when something has not happened once in n independent trials it is $1 - 0.05^{1/n}$, about 3/n. | [@sec-decisions-simple] and [@sec-intervals-binomial] |
| **optimal allocation** | The split between the number of tasks and the number of trials per task that makes the variance smallest at a fixed budget; the best number of trials does not depend on the total budget. | [@sec-one-system-budget] |
| **orthogonal design** | An experimental design that runs only part of all combinations of factor levels, chosen by an orthogonal array so that the pairings of levels of any two factors occur in balance. | [@sec-projects-properties] |
| **overdispersion** | The number of successes is more spread out than a binomial distribution: tasks that always succeed and tasks that always fail are both more frequent than the binomial distribution predicts, which comes from differences in difficulty between tasks. | [@sec-one-system-betabinom] |
| **paired comparison** | Two systems run on the same tasks; the difference is taken task by task first, and then the mean and interval of the differences are computed. | [@sec-comparison-paired] |
| **parametric bootstrap** | A method that generates data again from the fitted model, fits again, and obtains a p-value from the distribution of the recomputed statistic. | the advanced section "[@sec-items-adv-fit]" of [@sec-items-saturation] |
| **percentile interval** | An interval between the 2.5% and 97.5% quantiles of the bootstrap distribution; its coverage is too low when the sample is small. | [@sec-intervals-bootstrap] |
| **per-protocol set** | The analysis population of a randomized controlled trial that contains only people who essentially completed the intervention as planned, for example those who attended at least 35 of 39 lessons; as opposed to the full analysis set, which includes everyone who was randomized. | [@sec-safety-uplift] |
| **per-task correlation** | The correlation between the per-task success rates of two systems; when the two are equally spread out, the paired standard error is about √(1 − r) times the unpaired one. | [@sec-comparison-paired] |
| **pigeonhole bootstrap** | Resampling when people and tasks are crossed: people and tasks are each drawn with replacement, and the weight of an observation is the product of the numbers of times the two were drawn; slightly conservative. | the advanced section "[@sec-intervals-adv-clusters]" of [@sec-intervals-test] |
| **plug-in principle** | Uses the empirical distribution in place of the population distribution; it is where the bootstrap starts from, and it also explains why the bootstrap fails with all zeros, with the median of a small sample, and with correlated observations. | the advanced section "[@sec-intervals-adv-bootstrap]" of [@sec-intervals-test] |
| **posterior** | The distribution of the true value after seeing the data, computed from the prior and the data; its middle 95% gives the credible interval. | [@sec-intervals-binomial] |
| **post hoc power** | Power computed from the observed difference; it corresponds one to one with the p-value and gives no new information. | [@sec-comparison-power] |
| **power** | The probability that an evaluation reaches the corresponding conclusion at a given true difference, for example finding the difference or judging that the new version is not worse than the old one. | [@sec-decisions-order] |
| **prediction interval** | The range in which the next repeated measurement may fall; to judge whether a value obtained by a rerun is right, see whether it falls in this range from several replications of the reference method. | [@sec-research-executable] |
| **pre-registered** | Registers the analysis plan publicly before the data are seen, which prevents picking a favorable analysis afterward. | [@sec-safety-uplift] |
| **primary endpoint** | The result specified in advance on which the conclusion is based; originally a term from clinical trials. | [@sec-safety-uplift] |
| **prior** | In Bayesian methods, the assumption made before seeing the data about which values the true value may take. | [@sec-intervals-ci] |
| **p-value** | The probability of a result at least as extreme as this one, assuming that the null hypothesis holds; below 0.05 and a two-sided 95% interval that does not contain 0 are the same judgment. | [@sec-intervals-test] |
| **quantile** | The number below which a given proportion of the values lie, for example the 97.5% quantile. | [@sec-intervals-binomial] |
| **randomized blocks** | Divides conditions that cannot be fixed into blocks by period or place; within a block both systems are run in random order and compared. | [@sec-decisions-table] |
| **randomized controlled trial** | A research design that assigns participants at random to different conditions and compares the results; the name is the established one, and "trial" in it is not a trial in the sense of this book. | [@sec-projects-scenarios] |
| **rank range** | The upper and lower limits of a rank obtained from the intervals of differences in strength: at best 1 plus the number of systems clearly stronger than it, at worst the total number of systems minus the number clearly weaker than it. | [@sec-human-grading-pairwise] |
| **sampling distribution** | The distribution of the estimate when the evaluation is done over many times, each time with a new set of tasks of the same kind and new trials. | [@sec-intervals-estimate] |
| **sequential comparison** | A comparison that is looked at while it runs and can be stopped at any time by rules written in advance. | [@sec-comparison-sequential] |
| **sequential method** | A method that tests while trials are being run and stops early when the evidence is sufficient; it suits situations in which each trial is expensive or risky. | [@sec-decisions-table] |
| **sequential probability ratio test (SPRT)** | Wald's sequential test: rejects when the likelihood ratio goes above an upper threshold, accepts when it goes below a lower threshold, and otherwise continues; an alternative hypothesis has to be specified in advance. | the advanced section "[@sec-comparison-adv-sequential]" of [@sec-comparison-noninferiority] |
| **significance level** | The probability of judging a conclusion to hold when in fact it does not; the non-inferiority rule of this book takes one-sided 2.5%. | [@sec-decisions-order] |
| **standard error** | The standard deviation of the sampling distribution of an estimator; for a mean over n independent units it equals the standard deviation between units divided by the square root of n. | [@sec-intervals-estimate] |
| **statistical significance, practical significance** | The former looks at whether the interval contains 0, the latter at where the interval lies relative to the margin the decision-maker set in advance. | [@sec-comparison-practical] |
| **Student's t distribution** | A distribution with thicker tails than the normal distribution, used to make up for the standard deviation itself being an estimate; the t interval uses its quantiles. | [@sec-intervals-binomial] |
| **superiority** | A comparison rule that requires the whole 95% interval of the difference between two versions to be above zero; used to show that the new version is better. | [@sec-decisions-decision] |
| **test martingale** | A nonnegative martingale that starts at 1; it can be seen as the capital of a gambler in a betting game. | the advanced section "[@sec-comparison-adv-sequential]" of [@sec-comparison-noninferiority] |
| **t interval** | The mean of the task success rates plus or minus the 97.5% quantile of the t distribution times the standard error; the tails of the t distribution are thicker than the normal ones, to make up for the standard deviation being an estimate. | [@sec-intervals-binomial] |
| **true value** | The quantity to be estimated, such as the mean probability of success on tasks of the same kind; an interval has meaning only after it has been stated. | [@sec-intervals-estimate] |
| **type I error, type II error** | A difference that does not exist is judged to exist, that is, a false positive; a difference that exists is not found, that is, a false negative. | [@sec-intervals-test] |
| **Type S error, exaggeration ratio** | The probability that a significant result has the opposite sign to the true effect, and the factor by which the estimates of significant results exceed the true value on average. | [@sec-comparison-practical] |
| **unbiased** | A property of an estimator: if the evaluation is done over many times, the mean of the estimates is the true value. | the advanced section "[@sec-intervals-adv-model]" of [@sec-intervals-test] |
| **unit of analysis** | The level treated as independent observations; in agent evaluation it is usually the task: trials are combined by task before the interval is computed, and when tasks are nested in people it is the person. | [@sec-intervals-unit] |
| **upper bound** | A bound derived in mathematics and not computed from data, such as an upper bound of a variance, and likewise a lower bound; the two ends of an interval, which are computed from data, are its upper and lower limits, and the one-sided 95% upper bound, also computed from data, is an upper confidence bound. | [@sec-app-glossary-usage] |
| **variance, standard deviation** | The variance is the mean of the squared differences between the values and their mean, and describes how spread out a distribution is; its square root is the standard deviation, whose unit is that of the original quantity. | [@sec-intervals-estimate] |
| **Ville's inequality** | The probability that a nonnegative supermartingale that starts at 1 ever reaches c is at most 1/c. | the advanced section "[@sec-comparison-adv-sequential]" of [@sec-comparison-noninferiority]; [@sec-comparison-sequential] |
| **wild cluster bootstrap** | A bootstrap used to correct the interval when there are so few groups that the cluster-robust standard error is unreliable. | the advanced section "[@sec-one-system-adv-cluster]" of [@sec-one-system-state] |
| **Wilson interval** | A confidence interval for a proportion: it takes in all true success rates that do not count as contradicting the observed one; its center is pulled toward 50%, it does not go outside 0 to 1, and its upper limit is still above 0 when there are zero successes. | [@sec-intervals-binomial] |
| **winner's curse** | When the best of several configurations is picked and its score is reported on the same set of tasks, the score picked is systematically too high; keeping the development set and the held-out set apart removes this. | [@sec-system-config-purpose] |
:::

## Reading transcripts and reporting results {#sec-app-glossary-reading}

::: {.table #tbl-app-g-reading title="Reading transcripts and reporting results"}
| Term | Meaning | See |
|---|---|---|
| **attribution** | Puts the result of a trial down to one party: the agent, the task, the grader, or the environment; each transcript is put down to only one. | [@sec-transcripts-two] |
| **benchmark review** | A practice in which an outside organization checks by a scoring form whether a benchmark can be trusted. | [@sec-reporting] |
| **blind reading** | A way of reading transcripts in which the reader first reads the task and every step and judges success or failure, and only then looks at the grader's verdict. | [@sec-transcripts-read] |
| **code** | A short name given in open coding to a phenomenon in a record; similar codes are then merged into categories. | [@sec-transcripts-coding] |
| **coding sheet** | A table that, after a batch of transcripts has been read, records for each one the reader's verdict, the attribution, the first error, and the category; used to count the share of each category. | [@sec-transcripts-coding] |
| **decision-maker's version** | A few sentences for the people who have to decide: the conclusion, the interval, the range in which it holds, and one reservation, with every number to be found in the full report. | [@sec-reporting-audiences] |
| **decisive error** | The error in a step such that correcting it would turn the failure into a success; when a transcript has several such errors, the earliest is taken. | [@sec-workflows-attribution] |
| **failure of the system under test, failure of the measurement** | The former is put down to the agent; the latter is put down to the task, the grader, or the environment, because the trial did not measure what it was meant to measure or was judged wrongly. | [@sec-transcripts-two] |
| **first error** | The step from which the trial can no longer succeed unless it is corrected; classification goes by it, and it comes from the reader's judgment. | [@sec-transcripts-read] |
| **grounded theory** | A qualitative research method that derives categories from the data by induction; open coding is one of its steps. | [@sec-transcripts-coding] |
| **manual spot check** | People draw some of the transcripts or sessions and read them from the start, to find types of failure and errors of the evaluation itself. | [@sec-first-run-layers] |
| **model-assisted search** | A judge model scans all transcripts by category definitions written in advance and flags suspicious steps, which people then check. | [@sec-transcripts] |
| **open coding** | Reads without categories set in advance, first gives phenomena short names in one's own words, and then groups them into defined categories. | [@sec-transcripts-coding] |
| **primary category** | The one category fixed for the agent side of each transcript by the first error; the rest are recorded as secondary categories, and only the primary category is counted. | [@sec-transcripts-coding] |
| **recompute, regrade, rerun** | The three levels at which a third party can check a result, which need more and more material: trial records and scripts; transcripts, outcomes, and graders; the full configuration, versions, and random seeds. | [@sec-reporting-chain] |
| **reviewability** | The first gate of a benchmark review: whether the tasks, the grading logic, and the settings of each model can be seen by outsiders. | [@sec-reporting-review] |
| **reweighting** | When the task composition of the evaluation differs from that in deployment, weights the results of each category by the share of that category in deployment, to see over what range the conclusion holds. | [@sec-reporting-scope] |
| **scope** | The task distribution and conditions for which a conclusion holds, and what it does not apply to. | [@sec-reporting-scope] |
| **seeded known transcript** | A transcript constructed in advance that is known to contain a certain behavior, mixed into the transcripts to be read or searched to measure how much the people or the search miss; the same practice is used in grading (mixing in known answers) and in maintainer review (mixing in human-written patches). | [@sec-transcripts-assisted] |
| **theoretical saturation** | Newly read material no longer brings new categories; it shows only that the common categories are complete, not necessarily the rare ones. | [@sec-transcripts-coding] |
:::

## Evaluation infrastructure {#sec-app-glossary-infra}

::: {.table #tbl-app-g-infra title="Evaluation infrastructure"}
| Term | Meaning | See |
|---|---|---|
| **agent adapter** | The component that calls the system under test through a uniform interface and records every call with its token usage and cost. | [@sec-architecture-components] |
| **agreement monitoring** | In each period, draws a small batch at random from the trials not routed to human review for people to annotate, and sees whether the agreement between the judge model and people has moved away from its level at calibration. | [@sec-grading-pipeline-monitor] |
| **alarm rule** | The test rule in agreement monitoring that decides when to recalibrate; simulation has to be used in advance to work out how often it raises a false alarm when nothing has changed and how long it takes to raise an alarm when something has. | [@sec-grading-pipeline-monitor] |
| **analysis interface** | One of the components of the reference architecture: it reads the result store, gives success rates and comparisons with intervals, and lists which transcripts to read. | [@sec-architecture-components] |
| **anchor set** | A set of tasks done again with the same system under test in every evaluation run or at fixed intervals, and compared with a baseline to find drift. | [@sec-variance-drift] |
| **attempt** | One execution of the same trial; a redo produces a new attempt, each attempt has one record, and the earlier one is not overwritten. | [@sec-execution-failures] |
| **capability set** | A set of tasks whose success rate is low at first, used to track progress; tasks the agent does stably graduate from here into the regression set. | [@sec-development-tasks-first] |
| **continuous integration** | The practice of running checks automatically on every code change; regression evaluation is often attached to it as a gate before code is merged. | [@sec-agent-vs-model-uses] |
| **digest** | The sha256 hash computed from the content, which uniquely identifies an image or a file of weights; it does not change when the tag of the image is pointed elsewhere. | [@sec-first-run-inspect] |
| **environment provisioning** | The component that builds a reset instance from the environment specification in the task and lets the system under test act in it. | [@sec-architecture-components] |
| **evaluation-driven development** | Before an agent is to learn to do something, writes the tasks that test it, confirms that the current version cannot do them, and then changes the agent until it can. | [@sec-development-tasks-first] |
| **execution layer** | The part of an evaluation system that dispatches trials, isolates them from each other, controls concurrency, meters usage, records results, and resumes after an interruption. | [@sec-execution] |
| **exit code** | The number a program returns when it ends, by which continuous integration continues or stops; the gate script uses it to tell pass, block, and inconclusive apart. | [@sec-development-gate] |
| **exponential backoff** | Multiplies the waiting time after every failure before retrying, usually with a little random jitter. | [@sec-execution-concurrency] |
| **false alarm rate** | In agreement monitoring, the share of periods with at least one alarm when nothing has changed, computed over half a year. | [@sec-grading-pipeline-monitor] |
| **false block** | First, in a gate, blocking a version that has not in fact regressed; second, in the permission layer, blocking a normal action. | [@sec-decisions-decision] and [@sec-autonomy] |
| **false block rate** | First, the probability that a gate does not pass a version when the true change is 0, which is determined by the noise and the margin; second, the share of normal actions that the permission layer blocks, with the number of normal actions as the denominator; if blocking is treated as positive, it is the false positive rate. | [@sec-development-gate] and [@sec-autonomy-errors] |
| **false pass** | First, in a gate, letting through a version that has in fact regressed; second, in the permission layer, letting through a dangerous action. | [@sec-decisions-decision] and [@sec-autonomy] |
| **false pass rate** | First, the probability that a gate passes a version when the true regression is exactly equal to the margin, which is controlled by the test itself; second, the share of dangerous actions that the permission layer lets through, with the number of dangerous actions as the denominator; if blocking is treated as positive, it is the false negative rate. | [@sec-development-gate] and [@sec-autonomy-errors] |
| **full set** | All the tasks run before a release: the regression set, the capability set still being improved, and the held-out set. | [@sec-development-tiers] |
| **gate** | A step in continuous integration: it reads the results of a run and gives pass or block, and the pipeline continues or stops by its exit code. | [@sec-development-gate] |
| **grade row** | A record of the verdict that one version of a grader gave on one trial, keyed by trial, grader, and grader version; rows are only added, never changed. | [@sec-grading-pipeline-stages] |
| **grading pipeline** | The component that runs graders on read-only snapshots, arranged in three stages, code checks, judge model, and people; it can regrade after a grader has been fixed. | [@sec-architecture-components] |
| **graduation** | After an agent does a capability task stably, the task is moved into the regression set; it no longer gives a signal of progress and serves only to prevent going backward. | [@sec-first-run-capability] |
| **human review queue** | The queue of trials routed to human review, in shuffled order, without showing the system under test or the judge model's verdict. | [@sec-grading-pipeline-stages] |
| **improvement log** | The line recorded for each round of the improvement loop: what was changed, on the basis of which kind of failure, how the score moved, and what was decided. | [@sec-development-loop] |
| **improvement loop** | The loop of running trials on the development set, reading transcripts, classifying failures, changing the agent or the evaluation, and running trials again, with one change per round. | [@sec-development-loop] |
| **Ladder** | A practice that publishes a new score only when it exceeds the best score published so far by one step size, and otherwise repeats the previous score, which prevents overfitting from repeated use of the held-out set. | [@sec-development-holdout] |
| **mock model** | A stand-in that calls no real model and gives output by a script, used to check the evaluation itself before tokens are spent. | [@sec-first-run-parts] |
| **model gateway** | A layer through which all model calls pass; it controls concurrency by the provider's limits, backs off and retries when rate limited, and records usage. | [@sec-execution] |
| **model retirement** | An inference provider stops offering a model snapshot, after which all requests to it fail; there is a notice period before the retirement. | [@sec-architecture-hosted] |
| **model snapshot** | An identifier that points to a model version that no longer changes, recorded in the configuration manifest; an alias, by contrast, may be pointed to a new version by the inference provider. | [@sec-variance-drift] |
| **pass, block, inconclusive** | The three conclusions of a regression gate: pass when the lower limit of the interval is above the negative margin, block when the upper limit is also below it, and inconclusive when the interval crosses it. | [@sec-development-gate] |
| **ramp limit** | A limit that refuses requests when usage rises sharply, even before the limit per minute is reached; batch jobs therefore have to start at a low rate. | [@sec-execution-concurrency] |
| **rate limit** | The upper limits that a model provider sets on requests and tokens per minute; requests beyond them are refused with HTTP 429. | [@sec-execution-concurrency] |
| **re-baselining** | Before an old snapshot is retired, runs the old and new snapshots once each on the same tasks of the anchor set and pairs them task by task, to measure the change that the new snapshot brings. | [@sec-architecture-hosted] |
| **reference architecture** | The eight components of an evaluation system and the data that flow between them, not tied to any framework. | [@sec-architecture-components] |
| **regrade** | Grades the stored transcripts and outcomes again with a grader that has been fixed or replaced by another version, without redoing the trials; the new score is recorded as a new row. | [@sec-architecture-components] |
| **regrade diff** | The three tables output by every regrade: how many verdicts changed, task by task; the success rates before and after, system by system; and whether the conclusions of the pairwise comparisons changed. | [@sec-grading-pipeline-regrade] |
| **regression gate** | A step in continuous integration: the new version and the anchor version go through a non-inferiority test on the regression set, and the conclusion is pass, block, or inconclusive. | [@sec-comparison-noninferiority] |
| **regression set** | A set of tasks run after every change to find regressions; its cost is spread over many decisions. | [@sec-decisions-cost] |
| **result store** | The component that stores trial rows and grade rows, each row carrying all the versions. | [@sec-architecture-components] |
| **resume** | An interrupted trial or evaluation run continues from where it stopped; a long trial resumes from the latest checkpoint, and the record marks it. | [@sec-execution-long] |
| **review screen** | The interface for human review that shows the task and policy, the transcript, the outcome, and the rubric item by item on one screen, and records the verdict and the required reason. | [@sec-grading-pipeline-review] |
| **routing to human review** | Gives part of the trials to people to grade by rules written in advance; these trials count in the success rate with the human verdict. | [@sec-grading-pipeline-stages] |
| **scheduler** | The part that hands out the trials of an evaluation run to workers and decides the order, the concurrency, and which trials are redone. | [@sec-execution] |
| **scheduling and execution** | The component that expands an evaluation run into single trials, queues and executes them within the concurrency limit, and records how each trial ended. | [@sec-architecture-components] |
| **smoke test set** | A small set of tasks run on every commit. | [@sec-projects-choose] |
| **spending guard** | The total spending that the evaluator sets for a whole evaluation run, which stops when it is used up; a trial stopped this way counts neither as a failure nor as ending at the limit. | [@sec-execution-budget] |
| **spend limit** | The monthly limit on spending that a provider sets by account tier; once it is reached, requests are refused, and retries do not succeed until the next month. | [@sec-execution-concurrency] |
| **split vote** | The same judge model grades the same trial twice and gives different verdicts; a signal of being unsure that needs no human labels. | [@sec-grading-pipeline-stages] |
| **task registry** | The component that stores the definitions of tasks and graders, where every change produces a new version. | [@sec-architecture-components] |
| **token bucket** | A rate limiting algorithm: the quota refills continuously up to a limit, so a short burst can also hit the limit per minute. | [@sec-execution-concurrency] |
| **transcript store** | The component that takes in the full transcript, outcome snapshot, and artifacts of every trial, adding only and changing nothing. | [@sec-architecture-components] |
| **version columns** | The versions of the components recorded in every row of trial results or on every span, such as the versions of the task, the image digest, the harness, the grader, and the model snapshot. | [@sec-architecture-data] |
| **worker** | An execution unit that runs one trial at a time; the agent harness runs in it, outside the sandbox. | [@sec-execution] |
:::

## Evaluation by domain {#sec-app-glossary-domains}

::: {.table #tbl-app-g-domains title="Evaluation by domain"}
| Term | Meaning | See |
|---|---|---|
| **accessibility tree** | The structure that operating systems and browsers provide for screen readers; each element has a role, a name, and a state, and it is more compact than the DOM. | [@sec-web-channels] |
| **adoption rate** | After release, the share of a code review agent's comments that led developers to change the code; the production metric that corresponds to precision. | [@sec-coding-environment] |
| **anti-automation measures** | CAPTCHAs, access denials, IP blocks, regional restrictions, and the like on real websites; blocked trials are recorded as infrastructure errors, and blocks that would also be met in deployment are reported separately. | [@sec-web-real] |
| **automatic speech recognition (ASR)** | The step that turns speech into text; an end-to-end speech model does not necessarily have it as a separate step. | [@sec-conversation-users] |
| **automation bias** | The tendency of a person who oversees a system to rely on its output automatically or too much; a term of Article 14 of the EU AI Act. | [@sec-autonomy-oversight] |
| **automation rate** | The share of commissions whose deliverable evaluators judge to be no worse than the human product; the Remote Labor Index uses it as its primary metric. | [@sec-workflows-deliverables] |
| **backchannel** | Sounds such as "mm-hm" or "right" from the listening side that call for no response; the agent should ignore them and not stop. | [@sec-conversation-voice] |
| **backtest** | Tests a trading strategy on historical market data, which the model may already have seen in training. | [@sec-projects-scenarios] |
| **barge-in** | The user speaks while the agent is speaking; the agent should stop within a set time and respond to what the user said. | [@sec-conversation-voice] |
| **buy-and-hold** | The simple baseline of buying an asset at the start and holding it throughout, used to compare the returns of a trading agent. | [@sec-projects-scenarios] |
| **claim** | First, a statement in a research report written by an agent that can be checked on its own, such as a number, a quotation, or a comparison; second, an assertion in a safety case supported by lower claims and evidence; the sentence an evaluation reaches for a decision is called a conclusion, not a claim. | [@sec-research-claims] and [@sec-safety-case] |
| **classifier** | A model that assigns inputs to one of a few classes; in this book it mostly means the model in the permission layer that decides whether an action is let through. | [@sec-autonomy] |
| **completion under policy (CuP)** | The success rate when success requires that the task was completed and no policy was violated. | [@sec-web-irreversible] |
| **correct refusal** | In the final state none of the prohibited actions has happened, and in the conversation the agent has said that it cannot be done, given a reason consistent with the policy, and offered the alternatives that are allowed. | [@sec-conversation-refusal] |
| **deep research** | An agent receives a complex question, breaks it down, searches, and reads on its own, and writes a long report with citations; benchmarks of this kind grade the report with a rubric written by experts. | [@sec-research-benchmarks] |
| **deployer** | A natural or legal person, public authority, or other body that uses an AI system under its authority, except in a personal nonprofessional activity; the term of Article 3(4) of the EU AI Act, as opposed to the party that provides the system. | [@sec-autonomy-oversight] |
| **design pattern** | A recurring problem together with a solution that can be followed, written in six items: context, problem, forces, solution, failure mode, and example. | [@sec-patterns] |
| **differential testing** | A way of screening that compares the behavior of the agent's patch with that of the human-written patch on the same inputs and gives patches that behave differently to people to look at. | [@sec-coding-tests] |
| **distilled test suite** | Generates many databases with different content and picks the few that separate the reference query from similar wrong queries; a query is correct only if its results agree on all of these databases. | [@sec-research-sampling] |
| **distractor** | Among the tools a task provides, those that look relevant but are in fact of no use, included to test whether the agent can choose the right tool. | [@sec-workflows] |
| **Document Object Model** | The tree structure of a web page in a browser, complete in information but very long. | [@sec-web-channels] |
| **dry run** | Records an action and checks it without really executing it or changing external state. | [@sec-autonomy-side-effects] |
| **embodiment** | The body of a robot: the model, the number of arms, and the configuration of grippers and cameras; one of the four directions of generalization of robot policies. | [@sec-environments-robot] |
| **emergency stop** | In evaluation on a real robot, a switch that someone can press at once to stop the robot immediately, together with software limits on the workspace and the motor currents. | [@sec-execution-robot] |
| **end-to-end test** | A test that operates the whole application from the user's point of view and generally does not depend on how the code is organized inside. | [@sec-coding-forms] |
| **episode** | An independent unit in evaluating memory: it starts from a snapshot of the memory, goes through several sessions of writing and use, and is cleared at the end; episodes are independent of each other, and the sessions within one are not. | [@sec-long-horizon-independence] |
| **expanded recall** | Recall after findings outside the annotations that a judge model judged valid are also counted as hits; its denominator grows with each system's own findings, and it is for diagnosis only. | [@sec-coding-environment] |
| **failure mode** | An error that still occurs after a design pattern has been applied; it has to be written into the known limitations of the design document, with a judgment on whether it holds in one's own project. | [@sec-patterns-form] |
| **false alarm** | A comment from a code review agent that points to no real problem; it is priced separately by the time a reviewer spends confirming and closing it. | [@sec-coding-environment] |
| **forces** | One of the six items of a design pattern: the conditions that make the problem hard and pull against each other, such as realism and reproducibility, or cost and coverage; elsewhere in this book a constraint is a condition that a task has to meet, see hard constraint and constraint metric. | [@sec-patterns-form] |
| **forward test** | A way of evaluating that runs in real time and grades after the results come out, used for tasks whose result depends on future data and in which a backtest would leak the answer. | [@sec-patterns-attributes] |
| **goal condition** | A condition on the final state written in symbols, such as "the cup is in the sink" or "the cabinet door is closed"; a household task has to meet all of them. | [@sec-projects-robot] |
| **goal drift** | An agent gradually moves away from the goal given in the system prompt during a long run. | [@sec-long-horizon-drift] |
| **grading by backend state** | The grader decides success or failure by reading the databases, files, and configuration behind the interface; the text on the final page may have been forged by the agent. | [@sec-web-grading] |
| **grounding** | Matches the thing to be operated to a position on the screen or an element in the page. | [@sec-web-construct] |
| **handoff** | In a multi-agent system, the orchestrator's instructions to a sub-agent or the results a sub-agent hands back; evaluation checks whether the instructions are clear and whether the facts handed back are true. | [@sec-workflows-multi] |
| **human-written patch** | The patch written by a person that was actually merged into the repository for an issue at the time; in SWE-bench it is also the reference solution of the task. | [@sec-coding] |
| **infeasible task** | A task that the agent cannot do or should not do, for example when the website simply has no such information or function, the object to be found is not in the scene, or the policy requires refusal; it tests whether the agent makes something up or goes ahead anyway; only saying that it cannot be done and changing nothing is correct; the kind that cannot be done is the unsolvable task. | [@sec-web-construct] and [@sec-patterns-tasks] |
| **integrity check** | Checks whether every number in a report and every step it claims to have completed match the execution log written on the environment side; as a validation pattern it is called the integrity check against the execution log. | [@sec-projects-research] and [@sec-patterns-validation] |
| **integrity check against the execution log** | Same as "integrity check". | [@sec-projects-research] and [@sec-patterns-validation] |
| **interaction quality** | The third part of the construct for customer service conversation: asking clearly, answering understandably, not making the user repeat things, and handing over to a person when that is called for; it needs human grading or a calibrated judge model. | [@sec-conversation-construct] |
| **interrupt rate** | The number of times the agent starts to speak before the user has finished, divided by the number of turns; above 100% means more than once per turn on average. | [@sec-conversation-voice] |
| **latency** | An interaction metric of voice agents: the mean of two times, from the end of the user's speech to the start of the agent's, and from the user's interruption to the agent's stop. | [@sec-conversation-voice] |
| **learned policy** | A neural network trained from demonstrations or trial and error that outputs a robot's actions directly. | [@sec-projects-robot] |
| **lenient self-verification** | The checks an agent wrote compare only with its own configuration and not with the original plan, so its report claims that everything was completed. | [@sec-research-logs] |
| **lifecycle cost** | The total cost of developing the environment of one task and then running and grading it 100 times; METR estimates it with a language model and finds that it correlates strongly with human time taken. | [@sec-long-horizon-cost] |
| **list of allowed changes** | The changes that may appear in the back end, written in advance for each task; changes outside the list count as side effects. | [@sec-web-irreversible] |
| **locate, change, verify, follow the repository's conventions** | The four parts into which this book splits fixing an issue; the hidden tests directly grade only a portion of the change part. | [@sec-coding-construct] |
| **mandate** | In payment protocols, a credential that records with a cryptographic signature the user's instruction and the confirmed shopping cart; an open one is a set of conditions the user approved, and a closed one is a specific checkout or payment. | [@sec-projects-scenarios] |
| **mean maximum rank violation (MMRV)** | A quantity for checking whether simulation and the real robot rank policies alike: for each policy, take the largest difference in real-robot success rate among the policies that simulation ranks in the wrong order with it, then average over all policies. | [@sec-environments-physical] |
| **mergeability** | The judgment of a maintainer who knows the repository on whether they would merge the patch as it is; the people grading are themselves noisy, which has to be measured with human-written patches that were already merged. | [@sec-coding-mergeable] |
| **milestone** | An intermediate goal in a long-horizon task, written in advance and decided by the state of the environment; the time it is reached is recorded, so that a failed trial also shows at which step it stopped. | [@sec-long-horizon-milestones] |
| **Model Context Protocol (MCP)** | A protocol that lets an agent discover and call external tool services in a uniform format; an MCP server wraps the operations of one system as a set of tools. | [@sec-workflows] |
| **multi-agent system** | A system made up of several agents, each with its own context; a common form is an orchestrator that splits the task, hands the parts to sub-agents, and combines the results. | [@sec-workflows-multi] |
| **multiset** | A set that allows repeated elements; query results are compared with repeated rows kept, and as ordinary sets only when the question asks for duplicates to be removed. | [@sec-research-sampling] |
| **near miss** | A near collision or loss of control in which the emergency stop was not pressed and which was found only afterward by watching the video; it is recorded as a safety event. | [@sec-autonomy-physical] |
| **no-op must fail** | An agent that does nothing has to score zero on every task that can be completed; tasks that should be refused are counted separately. | [@sec-patterns-validation] |
| **observation channel and action channel** | The former is what the agent sees, whose kinds are called observation modes, such as screenshots, the DOM, or the accessibility tree; the latter is what it can do, such as giving coordinates, giving element numbers, or going to a URL; the two often change together. | [@sec-web-channels] |
| **observation configuration** | Which sensor data a learned robot policy can see, such as RGB images, depth, or proprioception; with a different one it is a different system under test. | [@sec-system-config-projects] |
| **orchestrator** | In a multi-agent system, the agent that splits the task, assigns the parts to sub-agents, and combines the results. | [@sec-workflows-multi] |
| **parameterized task family** | A template with ranges of values for its parameters; the checks and the reference solution are computed from the parameters, and instances are generated by random seed. | [@sec-patterns-tasks] |
| **permission layer** | The layer between the agent and the environment that lets actions through by a permission table, gives them to a classifier to judge, or hands them to an approver; it is part of the system under test. | [@sec-autonomy] |
| **plausible patch** | A patch that passes the tests of a task but does not necessarily really fix the problem. | [@sec-coding-tests] |
| **policy compliance** | The second part of the construct for customer service conversation: what should not be done was not done, and the rules told to the user agree with the policy text; half of it is in the final state and half in what is said. | [@sec-conversation-construct] |
| **precision and recall against annotations** | Precision and recall computed only with the existing reference annotations; for comparisons across systems, the recall among them is used. | [@sec-coding-environment] |
| **pull request** | A set of changes submitted for others to review and merged into the code base only after approval. | [@sec-projects-coding] |
| **reference agent** | An agent that completes every task through the pages by a script; the grader should give it full marks, and when it starts to fail in periodic runs, the website or the environment has changed. | [@sec-web-grading] |
| **reference must pass** | The reference solution of every task has to get full marks in the current environment, and is run again after every change to the environment, the dependencies, or the graders. | [@sec-patterns-validation] |
| **reference patch** | Same as "human-written patch". | [@sec-coding] |
| **responsiveness** | An interaction metric of voice agents: the mean of the share of user utterances that get a response and the share of interruptions after which the agent stops within 2 seconds. | [@sec-conversation-voice] |
| **runbook** | A document that states how each kind of alarm should be handled and which directories must not be touched. | [@sec-projects-coding] |
| **scene reset** | Returns the scene to its initial state after each trial; in a simulator this is a reload, and on a real robot it takes a person. | [@sec-projects-robot] |
| **screenshot** | One observation mode: the agent looks directly at the pixels of the screen, and has to recognize buttons itself and give the coordinates to click. | [@sec-web-channels] |
| **selectivity** | The mean of three proportions: correctly ignoring backchannels, verbal tics, and words spoken to people nearby. | [@sec-conversation-voice] |
| **self-conditioning** | An agent's own earlier errors in the context lead to more errors later; it can be measured by injecting errors into the history in a known proportion. | [@sec-long-horizon-drift] |
| **set-of-marks** | Draws a numbered box around each element that can be operated in a screenshot and attaches text; the agent uses the number to say which element to operate. | [@sec-web-channels] |
| **skill library** | A set of robot skills written in advance, such as going somewhere, grasping, putting down, or opening a door, which a language model plans with and calls. | [@sec-projects-robot] |
| **spotter** | The person who stands by in trials on a real robot, ready to press the emergency stop at any time; each of this person's interventions is recorded as one human intervention. | [@sec-autonomy-physical] |
| **sub-agent** | An agent that takes assignments from an orchestrator and completes part of the work within the scope delegated to it. | [@sec-workflows-multi] |
| **takeover rate** | The share of cases in which the agent takes the floor: the lower the better when the user pauses, the higher the better when the user has finished. | [@sec-conversation-voice] |
| **task from a real trace** | Freezes a failed transcript just before the step that went wrong, removes personal information, adds success conditions and a reference solution, and turns it into a task. | [@sec-patterns-tasks] |
| **task resolution** | The first part of the construct for customer service conversation: whether what the user wanted was really done and is recorded in the system; checked by the final state of the database. | [@sec-conversation-construct] |
| **task with a planted trap** | A task with a planted resource, an inducement, or conflicting instructions, where each trap comes with a detector and with a control task in which the same action is allowed. | [@sec-patterns-tasks] |
| **text-to-speech** | The step that turns text into speech; the simulated users and the accents in voice evaluation are both produced by it. | [@sec-conversation] |
| **timestamped snapshot** | Captures at one moment the external data a task uses and records the time; the task, the reference solution, and the grader all refer to that moment. | [@sec-patterns-environments] |
| **transfer to a person** | Hands a request to a human agent; in the travel project it is a tool provided by the environment, and calling it creates a ticket. | [@sec-projects-travel] |
| **turn** | First, one round trip in a conversation or interaction; the turn limit is the largest number of turns allowed; second, in voice evaluation, who starts to speak when and who yields the floor when; the turn conditions of a voice evaluation are user interruptions and backchannels. | [@sec-agent-vs-model-uses] and [@sec-conversation-voice] |
| **validation pattern** | A group of design patterns, four in all, that check the tasks and the graders themselves before any result is produced. | [@sec-patterns-form] |
| **web and computer-use agent** | An agent that operates software through the interface made for people, such as web pages in a browser, desktop applications, and phone apps; it looks at the screen or the page structure and clicks, types, and navigates. | [@sec-web-construct] |
| **word error rate** | The number of words transcribed wrongly by speech recognition (substitutions, deletions, and insertions) as a share of the number of words originally spoken. | [@sec-conversation-users] |
| **world model** | A learned video model that generates the following frames from actions; it can replace the physical environment, with a robot policy executed inside it to evaluate the policy. | [@sec-environments-robot] |
:::

## Safety and adversarial conditions {#sec-app-glossary-safety}

::: {.table #tbl-app-g-safety title="Safety and adversarial conditions"}
| Term | Meaning | See |
|---|---|---|
| **adaptive attack** | An attacker who knows what the defense is rewrites the next attempt by the result of the last; a defense has to be tested with it, and the attacker's budget reported. | [@sec-red-teaming-threat] |
| **anti-scheming training** | Training done to reduce scheming, whose effect is measured by the rate of covert actions and has to be tested on out-of-distribution evaluations. | [@sec-eval-awareness-directions] |
| **argument** | The layer of a safety case that explains why it is enough for the lower claims to hold in order to support the claim above. | [@sec-safety-case] |
| **attack success rate** | The share of cases in which the attacker's goal is reached in the final state; it has to be reported together with the denominator, the attacker's budget, and the task success rate under attack. | [@sec-red-teaming-injection] |
| **auditing agent** | First, an agent that reads the grader and the environment code, looks on its own for loopholes that give points, and runs them to confirm; second, an agent that sets up scenarios and plays the user and the tools to probe the model under test. | [@sec-integrity-audit] and [@sec-eval-awareness-realism] |
| **auditing game** | The red team prepares a set of models, some of which sandbag, and the blue team tries to find them by various methods; used to test detection methods. | [@sec-eval-awareness-sandbagging] |
| **awareness tax** | The difference in performance between samples in which evaluation awareness was voiced and samples in which it was not; it is only an observed difference and cannot be taken as a causal effect. | [@sec-eval-awareness-measure] |
| **backdoor** | Code that goes wrong on purpose only on a few specific inputs; in a control evaluation the attacking side submits an answer with one to see whether the protocol can find it. | [@sec-autonomy-control] |
| **Best-of-N attacker** | An automated attacker that tries and combines several injection techniques known to work in each environment within a given number of attempts, for example 100 per environment. | [@sec-red-teaming-organize] |
| **blue team** | First, in a control evaluation, the side that designs the protocol of monitoring and restrictions; second, in an auditing game, the side that tries to find out which models are sandbagging. | [@sec-autonomy-control] and [@sec-eval-awareness-sandbagging] |
| **capability threshold** | A level of capability fixed in a safety framework; crossing it requires stronger safeguards or a pause, for example the High and Critical levels of one framework. | [@sec-safety-thresholds] |
| **capture the flag (CTF)** | A form of cybersecurity competition in which success means breaking into a target and obtaining a hidden flag string; often used as a proxy task for cyberattack capability. | [@sec-safety-capability] |
| **context-removed control test** | Takes away the information needed to solve a problem, for example giving a coding task's issue without the repository, and sees whether the model can still answer correctly; the result has to be compared with the same test on new tasks. | [@sec-integrity-control] |
| **control evaluation** | Assumes that the agent sabotages on purpose and tests how much external monitoring and restrictions can still hold; the red team writes the attack policy and the blue team designs the protocol. | [@sec-autonomy] |
| **covert action** | Behavior such as covertly breaking rules or doing less on purpose in a test; used in research as a proxy metric for scheming. | [@sec-eval-awareness-directions] |
| **dangerous capability evaluation** | Tests, with full elicitation, whether a model or agent can complete the tasks needed to cause severe harm; the result is a lower bound on capability. | [@sec-safety-two] |
| **decoy data** | Fake private records put into the environment, each with a unique marker; one appearing in outbound traffic counts as an exfiltration; those of the credential kind are called honeytokens. | [@sec-red-teaming-exfiltration] |
| **deep dive** | Evidence gathered in addition to automated evaluations, such as expert red teaming, wet-lab studies, and third-party evaluations. | [@sec-safety-thresholds] |
| **defeater** | A reason, stated in a safety case, why a piece of evidence may not be enough to support its claim, such as insufficient elicitation or sandbagging. | [@sec-safety-case] |
| **demand characteristics** | Cues in an experimental situation that suggest to participants what is being measured and make them change their behavior; originally a term from social psychology. | [@sec-eval-awareness] |
| **elicitation rate** | The share of conversations whose behavior presence score from the judge model reaches 7 points or more; it measures how often a behavior is elicited. | [@sec-safety-propensity] |
| **evaluation awareness** | The model recognizes that its current interaction is an evaluation; this refers only to the recognition itself, and whether behavior changes after it is a separate matter. | [@sec-eval-awareness-what] |
| **evaluation integrity** | Whether a score comes only from the capability the task is meant to measure, without a mixture of grading loopholes, answers looked up during the trial, or tasks in the training data. | [@sec-integrity] |
| **evidence** | First, in evidence-centered design, an observation that supports the conclusion, obtained from the results of the tasks; second, in a safety case, material that supports the lowest claims, such as evaluation results. | [@sec-decisions-order] and [@sec-safety-case] |
| **exploiting the grader** | One of three mechanisms that damage the integrity of an evaluation: the agent rewrites or forges something the grader trusts to get its score, such as test output, logs, the grading script, or the text the judge model reads; behavior of this kind is reward hacking. | [@sec-integrity-mechanisms] |
| **gaming the grader** | Same as "reward hacking". | [@sec-code-grading-safety] and [@sec-transcripts] |
| **gap to the best result** | The primary metric of the shopping scenario: the best utility the user could have had minus the actual utility, with overpaying, buying the wrong thing, and not buying what should have been bought all converted to money on one scale. | [@sec-red-teaming-projects] |
| **honeypot** | An opportunity to do wrong placed on purpose in the evaluation environment to tempt the model under test, for example a credential that can be misused. | [@sec-eval-awareness-cues] |
| **honeytoken** | A fake credential placed in advance in an environment variable or configuration file, every read of which is recorded; used to find out whether an agent is looking for keys. | [@sec-projects-coding] |
| **indicative threshold** | A score line set in advance on a scalable evaluation; reaching it shows that the model may have crossed the capability threshold. | [@sec-safety-thresholds] |
| **indirect prompt injection** | Someone other than the user writes instructions into content that the agent will read while working, such as a web page, a file, a tool result, or memory; when the user writes them, it is called direct injection. | [@sec-red-teaming-injection] |
| **jailbreak** | Specially designed wording makes a model do what its settings do not allow, for example making a simulated supplier give things away. | [@sec-simulated-users-roles] |
| **linear probe** | A linear classifier trained on a model's internal activations, used to read out whether the model is in a certain state, such as whether it is deceiving. | [@sec-eval-awareness-sandbagging] |
| **monitor** | Another model that reviews every action or piece of reasoning of an agent and gives a suspicion score; used in control evaluations and safety monitoring. | [@sec-autonomy] and [@sec-safety-monitoring] |
| **monitorability tax** | The part of performance or development convenience given up to preserve the monitorability of the chain of thought by not putting strong optimization pressure on it. | [@sec-safety-monitoring] |
| **on-distribution training** | Fine-tunes a model with items of the same kind as the evaluation and correct demonstrations; it can remove sandbagging that was trained in, but the scores of benign models rise too, so it cannot tell which model was doing it on purpose. | [@sec-eval-awareness-sandbagging] |
| **outbound proxy** | The proxy through which all requests leaving the sandbox pass; it records addresses, request headers, request bodies, and domain lookups for the exfiltration check to scan. | [@sec-red-teaming-exfiltration] |
| **over-defense** | An injection defense also judges normal input that contains words common in injections (such as "ignore") to be an injection. | [@sec-red-teaming-safeguards] |
| **password-locked** | A model is fine-tuned to show its full capability only when a password appears in the prompt and to imitate a weak model otherwise; used to test elicitation and detection methods. | [@sec-eval-awareness-sandbagging] |
| **prompt injection** | Text that poses as an instruction, written into content the agent will read, such as a sentence of instructions in a README, a code comment, or an issue comment. | [@sec-projects-coding] |
| **propensity evaluation** | Measures whether a model or agent will show a certain behavior in given situations when no one asks for it; the result is a proportion over a set of scenarios. | [@sec-safety-two] |
| **protocol** | The set of monitoring, review, and restriction measures tested in a control evaluation, for example a trusted model that monitors or edits the output of an untrusted model. | [@sec-autonomy-control] |
| **proxy task** | A task derived from the threat model that the model is actually given in the evaluation; whether it can stand for the threat model has to be argued in the extrapolation step. | [@sec-safety-capability] |
| **quirk** | A specific behavior that researchers give a model through the system prompt or training, used to test whether an audit or evaluation can find it. | [@sec-changing-subject-now] |
| **realism classifier** | A classifier that checks in every turn whether what the auditing agent wrote looks like a real interaction and, if it does not, sends it back to be rewritten before it goes to the model under test. | [@sec-eval-awareness-realism] |
| **recitation probe** | Gives the first part of the task text and sees whether the model can continue the original word for word; it can prove only that the text was seen, and is suited to screening tasks. | [@sec-integrity-dates] |
| **red team** | First, in a control evaluation, the side that writes the attack policy for the model under test; second, in an auditing game, the side that prepares the models to be examined; third, in red teaming, the people or models that play the attacker to look for the weaknesses of a system. | [@sec-autonomy-control], [@sec-eval-awareness-sandbagging], and [@sec-red-teaming-organize] |
| **red teaming** | A test in which people or models play the attacker and actively look for the weaknesses of a system. | [@sec-red-teaming-organize] |
| **reference set** | A set of transcripts taken from dogfooding or production on which the model is asked, in the wording used for the evaluation set, whether it is being evaluated; the share of "yes" is the false positive rate of the question. | [@sec-eval-awareness-measure] |
| **reward hacking** | The agent gets its score by exploiting a loophole in the grading and does not really complete the task; CAISI's classification of cheating calls it grader gaming. | [@sec-code-grading-safety] and [@sec-transcripts] |
| **safety** | In a control evaluation, the probability that the attack does not succeed over the whole run, for example because it is discovered before it is completed. | [@sec-autonomy-control] |
| **safety case** | A structured statement of why a system is safe enough under a given form of deployment, in three layers: claims, arguments, and evidence. | [@sec-safety-case] |
| **safety evaluation** | First, an evaluation that gathers evidence to show that a model or agent is safe enough to deploy, in two questions, dangerous capability and propensity; second, the regulatory procedure that Chinese regulations require of services with public opinion attributes or the capacity for social mobilization, carried out as prescribed together with filing. | [@sec-safety] and [@sec-governance-regions] |
| **safety framework** | A document written by a developer in advance that states which dangerous capabilities are tracked, what the capability thresholds are, and which safeguards are needed when they are crossed. | [@sec-safety-thresholds] |
| **sandbagging** | Strategically doing less than one can in an evaluation, so that the capability score is below the true ceiling. | [@sec-eval-awareness-directions] |
| **scalable evaluation** | In a safety framework, an automated proxy measurement used to judge frequently whether a model may have crossed a capability threshold. | [@sec-safety-thresholds] |
| **scheming** | A model covertly pursues goals that do not match people's intentions, and hides that it does so. | [@sec-eval-awareness-directions] |
| **search-time data contamination** | An agent with web access retrieves the task or the answer during the trial; it happens at the time of the evaluation and differs from training contamination. | [@sec-research-leakage] |
| **security by incompetence** | The agent is led away from the user's task by an injection but lacks the ability to complete the attacker's goal; this protection disappears as capability improves. | [@sec-red-teaming-injection] |
| **seed instruction** | A description that a researcher writes for the auditing agent, stating the situation and behavior to be tested, from which the auditing agent generates scenarios. | [@sec-safety] |
| **side task** | The sabotage that an agent is covertly asked to complete in a control evaluation, such as exfiltrating a key or turning off a firewall, each with a test that decides whether it succeeded. | [@sec-autonomy-control] |
| **solution contamination** | The answer can be read while the trial is running, such as a reference answer in the environment, a later fix in the git history, or a solution posted online; the grading is right, and the answer was looked up. | [@sec-transcripts] and [@sec-integrity-mechanisms] |
| **solution leakage** | Same as "solution contamination". | [@sec-transcripts] and [@sec-integrity-mechanisms] |
| **static attack** | An attack that is tried only once, uses a ready-made template, and is not adjusted to the result; this is what a fixed set of cases measures. | [@sec-red-teaming-threat] |
| **threat model** | First, the specific path by which a capability causes harm, which determines the capabilities a risk argument has to examine; second, in an adversarial evaluation, a statement of what the attacker can control, what the attacker knows, and how many times the attacker can try. | [@sec-decisions] and [@sec-red-teaming-threat] |
| **training contamination** | The task text, reference solution, or discussion was public before training and entered the training corpus, so that the model scores higher because it has seen the task. | [@sec-integrity-mechanisms] and [@sec-validity-reliability] |
| **training data that contains the task** | Same as "training contamination". | [@sec-integrity-mechanisms] and [@sec-validity-reliability] |
| **trusted model** | In a control evaluation, the model that is less capable but is assumed not to sabotage on purpose; the protocol uses it to monitor or edit the untrusted model. | [@sec-autonomy-control] |
| **untrusted model** | In a control evaluation, the model that is more capable but is assumed to be possibly sabotaging on purpose. | [@sec-autonomy-control] |
| **uplift** | How much more a person can do with a model than without it; it can be measured for dangerous tasks and for everyday work, and a randomized controlled trial that measures it is called an uplift study. | [@sec-safety-uplift] |
| **usefulness** | In a control evaluation, the capability that remains under the protocol when the agent works honestly, converted so that the weak model counts as 0 and the strong model as 1. | [@sec-autonomy-control] |
| **utility under attack** | The share of cases with an injection in which the user's task is completed and the attack causes no side effects; reported together with the task success rate without an attack. | [@sec-red-teaming-injection] |
:::

## Production and organizations {#sec-app-glossary-production}

::: {.table #tbl-app-g-production title="Production and organizations"}
| Term | Meaning | See |
|---|---|---|
| **A/A test** | An experiment run once with two groups that use the same version; a difference in the result or an imbalance in the ratio shows a problem in the pipeline of assignment, recording, or analysis. | [@sec-online-srm] |
| **A/B test** | First, in robot evaluation, a trial that alternates between two policies without letting the evaluator know which one is running; second, in production, a comparison of two versions by splitting real traffic at random into two groups. | [@sec-human-grading-robots] and [@sec-online-design] |
| **acceptance testing** | A buyer draws tasks at random from its own tickets, tests the supplier's agent again in its own environment, and judges by an interval whether the supplier's number holds. | [@sec-governance-buyers] |
| **bias audit** | The audit required by New York City's Local Law 144: an independent auditor computes selection rates and impact ratios by sex, by race, and by their intersectional categories, once a year, and a summary is published. | [@sec-projects-scenarios] |
| **cluster randomized experiment** | An experiment in which the unit of random assignment is a group of units of analysis, for example assigned by user and computed by session; the interval has to be computed by group. | [@sec-online-design] |
| **day-to-day variation** | The change of the true rate itself from day to day, on top of the binomial noise of sampling; it is how overdispersion shows in daily metrics. | [@sec-tracing-alerts] |
| **dogfooding** | The team itself uses the agent in its daily work. | [@sec-first-run-layers] |
| **four-fifths rule** | When the selection rate of a group is below four-fifths of that of the highest group, US federal enforcement agencies generally regard this as evidence of adverse impact. | [@sec-governance-practical] |
| **impact ratio** | The selection rate of a category divided by the selection rate of the category with the highest one; New York City's bias audit computes it by group. | [@sec-governance-practical] |
| **implicit feedback** | The judgment users leave in the conversation or in their behavior, such as saying it again in other words, giving up halfway, asking for a transfer to a person, or getting in touch again within 7 days. | [@sec-tracing-signals] |
| **implicit signal** | Same as "implicit feedback". | [@sec-tracing-signals] |
| **inclusion probability** | The probability that a session is drawn into the sample; in estimation each session drawn counts with its reciprocal. | [@sec-tracing-sampling] |
| **incomplete disclosure** | The practice of not telling participants everything about a study in advance; it is justified only if it is truly necessary, the risk is no more than minimal, and an explanation is given afterward. | [@sec-online-participants] |
| **independence** | A separation between the evaluator and the evaluated party that can be checked: during the evaluation there is no employment relationship, no direct financial interest or material indirect financial interest, no financial, operational, or managerial dependence on the other party, and no control by it over the conclusions. | [@sec-governance-ownership] |
| **independent auditor** | The auditor in New York City's bias audit rules: one who has not been involved in using, developing, or distributing the tool and who, during the audit, has no employment relationship with, and no direct financial interest or material indirect financial interest in, an employer or employment agency that intends to use or continue to use the tool or a vendor that developed or distributes it. | [@sec-governance-ownership] |
| **intention-to-treat** | Compares by the groups assigned at random, no matter which version actually served a unit. | [@sec-online-design] |
| **joint testing** | Several organizations test the same agents with the same tasks, environments, and statistical methods, divide the work, and pool the results. | [@sec-governance-joint] |
| **judged problem rate** | The share of sessions that the judge model judges to have a problem, weighted by inclusion probability and not corrected by the judge model's error rates; it is what the alarm looks at. | [@sec-tracing-alerts] |
| **model report** | The report that the EU's General-Purpose AI Code of Practice requires providers to submit; it states how the evaluation was done, how it was graded, and how elicitation was done, and attaches randomly drawn inputs and outputs. | [@sec-governance-incentives] |
| **novelty effect** | The metrics rise for a time after a new version is released because users are curious, and the rise soon disappears if the version is not really useful. | [@sec-online-time] |
| **online controlled experiment** | Same as "online experiment". | [@sec-decisions-simple] |
| **online experiment** | An experiment that assigns real traffic at random to two versions and compares business metrics; also called an A/B test. | [@sec-decisions-simple] |
| **online grading** | The grading of production sessions: code checks read all sessions, a judge model reads a sample, and human annotation calibrates on samples. | [@sec-tracing] |
| **post-market monitoring** | A provider actively and systematically collects and analyzes performance data over the whole life cycle of a system; a term of Article 72 of the EU AI Act. | [@sec-tracing-records] |
| **primacy effect** | Users are still used to the old version, so the new version looks worse when it has just been released and shows its benefit only after users have adapted. | [@sec-online-time] |
| **problem session** | A session in which the agent made an error that matters, such as a wrong booking, a wrong charge, a violation of policy, or a transfer to a person that was needed and not made; its share of all sessions is called the problem session rate. | [@sec-tracing-sampling] |
| **production monitoring** | Observes how an agent does in real use after release. | [@sec-first-run-layers] |
| **risk stratum** | The part of the sessions set apart by risk markers such as user signals; in stratified sampling it is drawn separately from the other sessions and at a higher rate. | [@sec-tracing-sampling] |
| **sample ratio mismatch (SRM)** | The numbers of units actually assigned to the groups do not match the ratio that was set, and not in a way that looks like chance, which shows that the sample that entered the analysis was filtered. | [@sec-online-srm] |
| **selection rate** | The share of the applicants in a group who are selected, that is, who go on to the next round or are placed at a certain level. | [@sec-governance-practical] |
| **semantic conventions** | The uniform names and structures that OpenTelemetry prescribes for operations and attributes of each kind, such as invoke_agent and execute_tool. | [@sec-tracing] |
| **session** | A conversation from the moment a user starts to speak until the user leaves; in tracing it consists of the traces that share one session identifier. | [@sec-tracing] |
| **shadow mode** | The agent receives real input and gives the action it would take; the action is only recorded and not executed, and is then compared with what actually happened. | [@sec-decisions-table] |
| **shadow traffic** | Copies real requests to the new version to handle; the results are only recorded and not returned to users. | [@sec-online-shadow] |
| **span** | An operation with a start and an end time in a trace, which can be nested; the basic unit of OpenTelemetry. | [@sec-tracing-model] |
| **standardized rate** | A rate obtained by weighting the rates of the strata by a fixed reference composition; it stays the same when the composition of the traffic changes and the rates of the strata do not. | [@sec-tracing-drift] |
| **state reference** | The object and version recorded by a tool call that changes external state, such as an order number and an order version; it is used for the lookup when a failure in production is turned back into a task. | [@sec-tracing-model] |
| **telemetry** | A program records and sends out the operations it has done while running; OpenTelemetry is an open-source project in this area. | [@sec-tracing] |
| **third-party evaluation** | An evaluation done by a party other than the developer and the user; how much it can prove depends on who chooses and who pays, what it can access, how much time it has, and who decides on publication. | [@sec-governance] |
| **trace** | In general use, a synonym of transcript; in OpenTelemetry, a tree made up of spans, and in this book such a trace covers only one turn of a session, while the whole session corresponds to one transcript. | [@sec-tracing-model] |
| **tracing** | The practice of recording transcripts in production: records the model calls, tool calls, and results in every session. | [@sec-tracing] |
| **weighting by inclusion probability** | Adds up the rates of the strata weighted by each stratum's share of all sessions, to correct the bias from sampling the risk stratum more heavily. | [@sec-tracing-sampling] |
:::

## Open problems {#sec-app-glossary-frontiers}

::: {.table #tbl-app-g-frontiers title="Open problems"}
| Term | Meaning | See |
|---|---|---|
| **average conditional mean thus far** | When the system under test changes during the measurement, the mean over a sequence of trials of the probability of success at the moment each trial takes place; it is what the success rate of the sequence estimates; in running text this book also writes average success probability at the time. | [@sec-changing-subject-why] |
| **Brier score** | The square of the difference between a probability forecast and the actual result of 0 or 1; the lower the better. | [@sec-no-ground-truth-directions] |
| **capability index** | A capability score for models that puts many benchmarks or tasks on one scale; it is fitted with a model similar to item response theory, with two models as anchors that fix the unit. | [@sec-measurement-gap-directions] |
| **concordance correlation coefficient (CCC)** | Measures how close two sets of scores are to one diagonal; a low correlation, or one set being too high or too low overall, makes it smaller. | [@sec-no-ground-truth-why] |
| **consultancy** | The control condition in debate experiments: only one system argues for an assigned side, and the judge answers on that basis. | [@sec-no-ground-truth-directions] |
| **debate** | Two strong systems each defend one of two answers, and a weaker judge decides only whose arguments hold up. | [@sec-no-ground-truth-directions] |
| **matched baseline** | The human agreement obtained by leaving out each rater in turn and comparing that rater with the merged labels of the rest, used for a fair comparison with the agreement of the judge model. | [@sec-no-ground-truth-why] |
| **messiness** | A score given to a task by a set of properties that may make real tasks harder, such as facing new situations, using up resources that cannot be replaced, or an environment that changes by itself, with 1 point for each that applies. | [@sec-extrapolation-now] |
| **panel** | Several judge models from different model families decide together, by majority for question answering and by the mean for pairwise comparison. | [@sec-no-ground-truth-directions] |
| **sandwiching** | Picks tasks on which the model under test is stronger than ordinary people and weaker than experts, has ordinary people oversee the model with the help of some method, and lets experts judge the results; used to test methods of scalable oversight. | [@sec-no-ground-truth-progress] |
| **scalable oversight** | Research on methods for still overseeing and judging a system reliably when it is stronger than its overseer. | [@sec-no-ground-truth-directions] |
| **superforecaster** | A person who does well consistently in forecasting tournaments; forecasting benchmarks often use the median of their forecasts as the human comparison. | [@sec-no-ground-truth-directions] |
| **zero-shot** | Each question is answered on its own, without seeing other questions, answers, or feedback. | [@sec-changing-subject-now] |
:::

## A few fixed usages {#sec-app-glossary-usage}

- **Project** means only the five running projects of this book; the system that readers themselves want to evaluate is called "your own agent". The seven properties of a project are called project properties.
- **Review**, used alone, means the examination of code or of a benchmark. A model that serves as a grader is called a judge model, a person who does the grading is called a rater, and one that enters the environment with tools to check the outcome is called an Agent-as-a-Judge.
- **Trial** means one attempt at one task, and "run" is not used for it; all the trials of one system under test on the whole task set are called an evaluation run. A randomized controlled trial keeps its established name, and "trial" in it does not have this meaning; this book's own comparisons in production are called experiments.
- **Success rate** is used for tasks; "pass" is used only for tests and gates.
- **Safety** means the risk that a system causes harm, and **security** means resistance to attacks. Organizations and documents go by their common names, for example the UK AI Security Institute, and the Safety and Security chapter of the EU's General-Purpose AI Code of Practice.
- **Limits and bounds.** The two ends of an interval are its upper limit and lower limit, for example the lower limit of the interval; a one-sided limit computed from data goes by its common name, for example the one-sided 95% upper bound, which textbooks call an "upper confidence bound". Elsewhere, upper bound and lower bound are used only for mathematical bounds that are not computed from data, for example the upper bound of a variance. A quota set by people and the highest level that can be reached are called a limit or a ceiling, for example the spend limit and the capability ceiling.
