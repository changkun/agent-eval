---
status: done
synopsis: "How the design exercises of each chapter are done on the five running projects: what to do, at what scale, how many tokens and how many hours it takes, and the reference values the scripts give on the companion simulated data. In two parts, Volume 1 and Volume 2; can be filtered by project."
---
# Exercises by Project and Their Estimates {#sec-app-exercises}

A reader who has finished a chapter and turns to its design exercises finds a general requirement written for "your project": how many tasks, how many trials per task, how many transcripts to read. To actually do it, the reader also has to know what it means on the project they chose, how many tokens and how many hours it takes, and what numbers the script should print when the companion data are used. This appendix gives these details chapter by chapter and exercise by exercise; it expands @tbl-c03-exercises in [@sec-projects].

The content is divided by volume into two parts. [@sec-app-exercises-vol1] holds the exercises of Chapters 1 to 24 and cites only chapters of Volume 1; [@sec-app-exercises-vol2] holds the exercises of Chapters 25 to 43. Each exercise first repeats its general requirement in one or two sentences, and then has one row for each of the five projects, with what to do, the scale, and the estimate; where the companion simulated data are used, reference values are listed as well. Every row starts with the way of doing the exercise, in the words of @tbl-c03-exercises: "Run" means building the environment and running the agent, "Data" means using the companion simulated data, "Substitute" means doing what the row describes instead, and "Paper" means only designing, with nothing run. The exercise of Chapter 40 reads public benchmark records and is also marked "Data". Where a row has two ways, the first is the main one and the second starts with "Alternative"; the second is mostly a variant that uses the simulated data, for when the starter version is not built yet or a trial is too expensive. The robot project uses the solution with a language model and a skill library by default; where a learned policy is handled differently, this is stated separately.

## How the estimates are made {#sec-app-exercises-estimates}

Every estimate is computed by the same rule; it is an estimate of the order of magnitude, not a measurement. The size of one trial is that of the starter version in @tbl-c03-scale, and @tbl-app-h-basis lists the values used here. Tokens are counted as they are billed: the input of every model call (including the system prompt and the tool descriptions, sent again each time), the output, and the usage of the simulated user and of the judge model are all included. The time is the wall-clock time of one trial from start to end.

::: {.table #tbl-app-h-basis title="The size of one trial used for the estimates (starter version)"}
:::

The tokens of a way are the number of trials it runs times the tokens of one trial, with the two ends multiplied separately. A trial with a limit set by a level of the budget is counted at no more than the limit. Trials that act by a script and call no model (fake agents, adversarial agents) count no tokens. Usage outside the trials, such as a judge model that grades existing transcripts, is stated separately in parentheses. Numbers are given to two significant figures and written as in the text, for example 600,000, 60 million, and 160 million.

The time has two items. "In sequence" is how many hours it takes when one machine runs one trial at a time; running concurrently shortens it correspondingly. The trials of the open-ended research and robot projects need a GPU as well. "Human work" is the time people spend: writing tasks and graders, reading transcripts, annotating, and writing documents and conclusions. A way that uses the companion data runs no trials and takes 0 tokens; the scripts mostly finish within a few seconds, and the human work is the time to run the commands, read the output, and write the conclusion. Where the trials or transcripts of an earlier exercise are reused, only the new part is counted; where nothing is new, the row says "0 new trials" and names the run that is reused. The estimates of all the exercises on one project therefore add up to roughly the cost of doing the exercises of the whole book on that project.

The reference values all come from the companion simulated data (`data/`) and were obtained by running the scripts under `code/stats/` on the version of December 16, 2026. Every value is given with its command, and a reader who runs the same command should get the same numbers. The numbers marked as simulated data in the description of a way are mostly readings of the reference values; a few have no ready command and have to be counted directly from the files under `data/`. The transcripts constructed for Chapter 19 (`data/transcripts/`) are not trial data, and numbers obtained from them are marked as constructed transcripts. Numbers computed by a formula alone, without reading data, for example the one-sided upper bound when something has not happened once, are marked as computed values. The simulated data were generated with fixed seeds; they are not results of trials of real agents and cannot be used to judge the level of any real model. In the data of the long-running business project, each trial runs for a whole year and cannot be compared directly with the starter version, which runs for 30 days. Numbers this book chose for the exercises, such as margins and levels of the budget, are marked as set for illustration.

@fig-app-h-exercises filters the exercises by project, volume, chapter, and way. Each card gives the estimates of the ways and links to the exercise below; the sums at the top add up the first way of each exercise, separately for each project when all projects are selected. Where the page does not run scripts, reading the two parts below is enough; their content is the same.

```{figure}
//| figure: app-h-exercises
//| label: fig-app-h-exercises
//| fig-cap: "The design exercises of the selected project, at first the first project, coding and operations; press 'All projects' to have every card list the five projects. The exercises can be filtered by volume, chapter, and way, and all the conditions chosen hold at once. Each card gives the ways of doing one exercise on the selected project and their estimates; press the name of the exercise to go to it below. The estimates are computed by the rule of @tbl-app-h-basis; they are estimates of the order of magnitude, not measurements."
```

## Volume 1: Chapters 1 to 24 {#sec-app-exercises-vol1}

## Volume 2: Chapters 25 to 43 {#sec-app-exercises-vol2}
