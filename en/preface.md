---
status: done
---
# Preface {#sec-preface .unnumbered}

Suppose you have built an agent, and it does well whenever you try it. The decisions that come next are harder. Can it be released? After a change to the prompt, is the new version really better than the old one? A new model has come out: is it worth switching to? This book explains how to answer such questions with an evaluation. The agent does a set of tasks, each attempt is judged right or wrong, and then you work out what the resulting score shows and what it does not.

The book is for engineers and researchers who build or evaluate agents, and for people who publish or review agent benchmarks. A benchmark is a set of tasks published so that different parties can compare their results on it. Readers need to be able to write code, and to know how a large language model calls tools and how an agent completes a task step by step. No earlier study of statistics or measurement theory is needed: the main text explains both from the beginning.

## How the book is organized {#sec-preface-structure}

The book follows the order in which an evaluation is designed. First settle what to measure, then design how to measure it, then interpret the results and turn the evaluation into a system that can be run again and again. After that, the same method is applied in each domain. The last three parts are about harder situations. Sometimes the agent under test or a third party does not cooperate; the book calls these adversarial conditions. Sometimes the agent is already running in production. And some problems are not solved yet.

::: {.table #tbl-preface-parts title="The question each of the eight parts answers"}
| Part | Chapters | Question answered |
|---|---|---|
| I Foundations: Evaluation as Measurement | 1 to 5 | What conclusion can a score support? |
| II Design: Tasks, Environments, Systems, and Grading | 6 to 13 | How is a valid measurement constructed? |
| III Statistics and the Interpretation of Results | 14 to 20 | Is an observed difference real, and why did things fail? |
| IV Evaluation Infrastructure | 21 to 24 | How is an evaluation built into a system that can be run repeatedly? |
| V Evaluation Design by Domain | 25 to 32 | How are the same principles weighed in different domains? |
| VI Evaluation Under Safety and Adversarial Conditions | 33 to 36 | Does the measurement still hold when the subject under test or a third party does not cooperate? |
| VII Production and Organizations | 37 to 39 | How does evaluation connect to real use and to decisions in an organization? |
| VIII Open Problems | 40 to 43 | Which questions can existing methods not answer yet? |
:::

The first four parts are Volume 1. After reading them, the reader can design an evaluation for an agent and implement its graders, which are the programs, models, or people that judge each attempt. The reader can also give results with intervals, which say how uncertain a number is, and connect the evaluation to the development process. The last four parts are Volume 2. It assumes that the reader has read Volume 1 or knows its statistical methods and its design variables. The design variables are the things to settle one by one when designing an evaluation, such as which tasks to use and how to grade them. Where Volume 1 refers to Volume 2, the reference is only further reading, and the exercises of Volume 1 do not depend on it.

## How each chapter is written {#sec-preface-chapters}

Most chapters begin with a publicly reported event, a benchmark, or a document, set in a sidebar marked with its date. Chapters 3 and 32 and the four chapters of Part VIII have no such sidebar and start directly from the problem. Benchmark scores and the state of products go out of date. The main text therefore concentrates on two things: the design questions that the case raises, and the principles that still apply elsewhere. Where it uses specific numbers as examples, it says as of when they hold. Next come the possible designs and the cost of each. One of them is always the simplest option, which shows when nothing more complex is needed.

Except for Chapter 3, which introduces the projects, each chapter ends with design exercises. The exercises give the number of tasks and the number of trials (one trial is the agent doing one task once), and they estimate the tokens and the time. They set no spending limit, and readers decide for themselves. Expensive exercises also have a version that uses the companion data.

Chapters 4, 11, and 12 and Chapters 14 to 18 each have an advanced section before the exercises. It gives complete derivations and requires a basic knowledge of probability and statistics. It is collapsed by default on the page, and skipping it does not affect the later chapters. All exercises can be done with only the main text and the companion scripts.

## The five running projects {#sec-preface-projects}

All exercises in the book are done on five running projects: an unattended coding and operations agent, a travel booking and customer service agent, a long-running business agent, an open-ended research agent, and a mobile manipulation robot. These five were chosen because they are hard to evaluate in different ways. They differ in whether a program can tell if the work was done right, whether a task has a clear completion condition, and how much one trial costs.

[@sec-projects] gives their specifications. Readers choose one there and do the exercises of every later chapter on it. How each exercise is done on the five projects is in the comparison table of that chapter and in [@sec-app-exercises].

## Companion material {#sec-preface-materials}

The companion material is in the book's [public repository](https://github.com/changkun/agent-eval), and it can also be downloaded on its own as a [zip file](@@ROOT@@agent-eval-companion.zip). The zip file holds three directories of the repository: `data/`, the simulated trial data; `code/`, the analysis scripts; and `projects/`, starter versions of the five running projects that can be run. If you find an error in the text, the exercises, or the code, you can report it as an [issue](https://github.com/changkun/agent-eval/issues) in the repository.

`data/` is the companion trial data set. Each of the five projects has a table of results in which every row is one trial. The row names the system under test and the task, and gives the result, the number of steps, the tokens, and the time taken. The system under test is the agent being evaluated, together with its model, tools, and budget. The result means something different in each kind of project. It is success or failure in the coding, travel, and robot projects, the final funds in the long-running business project, and the grades of experts in the open-ended research project.

The data were simulated with fixed seeds and are not records of real agents; wherever the book uses them, it marks them "simulated data". The advantage of simulation is that the right answer is known. The parameters that generated the data and the true value of every system are written in `truth.json`. The true value is the system's real success probability, or its expected final funds or grade. After estimating with the book's methods, readers can check against it. Does the interval cover the true value? Was the difference between two systems detected correctly? `data/README.md` explains how the data were generated and what each column means.

`code/` contains the analysis scripts and the complete example of the first evaluation in Chapter 2. The analysis scripts need Python 3.10 or later and numpy. The first evaluation runs on the open-source framework Inspect, and its dependencies are listed in its own directory. The scripts print English when `--lang en` is added to the command. See `code/README.md` for usage.

## Reading routes {#sec-preface-routes}

Reading from beginning to end is the safest way, because later chapters use the designs that readers made in the earlier ones. When time is short, choose a route that fits your situation:

- **To build an evaluation for your own agent quickly**: read Chapters 1, 2, 3, and 5, then Chapters 6, 10, and 13. Go on to Chapters 14 and 17 to learn how to add intervals to results and compare two versions. Finish with Chapters 21 to 24.
- **To make a decision from an evaluation result**, such as approving a release or switching models: Chapters 1, 4, and 5, Chapters 14 and 17, and the report checklist in Chapter 20.
- **To do research on evaluation or publish a benchmark**: Chapters 4 and 6, Chapters 14 to 18 with their advanced sections, Chapter 33, and Part VIII.
- **For one domain only**: read Chapters 1 to 5, then your own domain in Part V, and go back to the matching chapter of Part II whenever a design variable is unfamiliar.

## Terms {#sec-preface-terms}

The book uses its terms in fixed senses, and [@sec-app-glossary] collects all of them. A few need explaining first. A trial is one attempt at one task. A transcript is the complete record of one trial, including what the agent said, which tools it called, and what came back. The outcome is the state of the environment when the trial ends, for example whether the order is in the database. A judge model is only a model that serves as a grader. "Project" refers only to the five running projects above, and "benchmark" only to a publicly released evaluation suite.
