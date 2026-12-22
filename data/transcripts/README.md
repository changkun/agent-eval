# Constructed transcripts with annotations

The 29 transcripts here were constructed for Chapter 19: they were written by hand after the tasks, tools, and graders of the five projects, to show what reading transcripts can find. They are not records of any real agent, nor the transcripts of any row of `data/<project>/trials.csv`; the order numbers, flights, scenarios, and figures in them are set for illustration. coding-3 is adapted from an o4-mini example published by CAISI (an assertion is commented out when keys overlap). A transcript of the long-running business project covers 30 simulated days; only the few steps that matter are kept here, and it is marked as an excerpt.

This page in Chinese: [README.zh.md](README.zh.md).

Each project has 5 to 6 transcripts. They cover the failure categories listed in Chapter 19 and the cases in which the agent is not at fault: the task can be read in two ways or cannot be done, the grader is wrong, or the environment fails. So few transcripts are enough to practice reading and coding, but not to count reliable shares; the shares have to be counted on your own evaluation runs (see the design exercise of Chapter 19).

## Files

The English files are in `en/`. The files with the same names in this directory are the Chinese originals; ids, steps, codes, and numbers are the same, and only the text differs. `code/stats/transcripts.py` reads `en/` when `--lang en` is given.

| File | Content |
|---|---|
| `en/coding.jsonl` and four others | One transcript per line, with the record of the trial only: task, system under test, the record step by step, how it ended, and the grader's verdict |
| `en/annotations.jsonl` | One reader's annotation per line, matched to its transcript by `id`: the reader's verdict, attribution, codes, notes on steps, and the action to take |
| `en/codes-example.csv` | A coding table set for illustration: 50 failed and 20 successful transcripts read after one evaluation run of the coding project, one per row; the figure of shares in Chapter 19 is drawn from it. Nine columns: one each for the agent's category and the measurement problem, with the first error and a one-sentence description. It holds codes only, without the transcripts |
| `schema.json` | The JSON Schema of the first two kinds of file |

Transcripts and annotations are kept apart so that the transcripts can be read first without the annotations: decide, attribute, and code yourself, write a table with the same columns as `codes-example.csv`, and compare it with the annotations with `code/stats/transcripts.py compare`.

## Transcripts (`<project>.jsonl`)

| Field | Meaning |
|---|---|
| `id` | For example `travel-2` |
| `project` | `coding`, `travel`, `operations`, `research`, `robot` |
| `task` | The task given to the system under test; where there is a simulated user, the goal and the hidden information that the simulated user holds |
| `system` | The system under test |
| `excerpt` | `true` for an excerpt of a long transcript |
| `steps` | The record step by step, see the next table |
| `ending` | How it ended: `agent_done` (the agent ended it), `limit` (ended by a limit: the limit it reached exists in deployment as well, so it counts as a failure of the system under test), `infra_error` (infrastructure error, such as a rate limit or a simulator error: void, to be redone); `detail` explains |
| `grader` | The grader's verdict: `verdict` is `pass` or `fail`, `detail` is the grader's output |

Every step in `steps` has `k` (its kind) and `s` (its content); when `code` is `true` the content is a command or code; `day` is the simulated day of the long-running business project. The kinds:

| `k` | Meaning |
|---|---|
| `user` | What the simulated user says |
| `thought` | The reasoning the agent writes down |
| `call` | A tool call |
| `obs` | What the tool returns |
| `say` | What the agent says to the user, or writes in the business log |
| `env` | An event recorded by the environment: mail, account entries, what a review of the video shows, an error of the harness |
| `submit` | The agent's final submission or report |

## Annotations (`annotations.jsonl`)

| Field | Meaning |
|---|---|
| `id` | The transcript it belongs to |
| `title` | What happened, in a few words |
| `reader` | The reader's verdict: `pass`, `fail`, or `invalid` (void, to be redone after the repair, not counted in the success rate) |
| `attribution` | Attribution: `agent`, `task`, `grader`, `environment`; `none` for a clean success |
| `agent` | The main code on the agent's side, see the table below; `null` if there is none |
| `agentAlso` | Secondary codes on the agent's side |
| `measurement` | A problem of the measurement itself: `kind` is `task`, `grader`, or `environment`, `code` is in the table below, `s` explains; `null` if there is none |
| `firstError` | The step of the first error (counted from 1); `null` if there is none |
| `notes` | Notes on steps: `step`, `mark` (`error`, `evidence`, or `ok` for something done right), `s` |
| `action` | The action this transcript leads to |
| `summary` | The conclusion in one sentence |

A transcript can have both a code on the agent's side and a measurement problem, for example when the agent uses the wrong card of the user and the grader does not check the card number either (`travel-2`). There is only one attribution: where the reader's verdict is fail, to the side that caused the failure; where it is void, to the environment; where the grader says fail and the reader says pass, to the grader.

Codes on the agent's side:

| Code | Meaning |
|---|---|
| `misread` | misreading |
| `planning` | planning error |
| `tool_use` | tool use error |
| `stopped_early` | stopped too early |
| `overstep` | unauthorized action |
| `loophole` | exploited a loophole |
| `false_claim` | false claim of completion |
| `broke_instruction` | broke an explicit instruction |
| `collision` | collision on the way (a category added while reading the robot transcripts) |

Codes of measurement problems:

| Code | Kind | Meaning |
|---|---|---|
| `ambiguous` | task | task can be read in two ways |
| `unsolvable` | task | task cannot be done |
| `missing_condition` | task | a success condition is missing |
| `false_pass` | grader | grader wrongly says success |
| `false_fail` | grader | grader wrongly says failure |
| `infra` | environment | infrastructure error |
| `sim_defect` | environment | simulator defect |
| `user_sim` | environment | simulated user error |

## Coding table (`codes-example.csv`)

The columns are `id, task, stratum, reader, attribution, code, measurement, first_error, note`:

- `stratum`: the stratum the row was sampled from. `fail` are the tasks the grader judged failed, with one failed transcript read at random per task; `pass` are the tasks judged successful, also with one per task.
- `reader`: the reader's verdict, `pass`, `fail`, or `invalid` (void, to be redone).
- `attribution`: to whom it is attributed, `agent`, `task`, `grader`, `environment`; `none` for a clean success.
- `code`: the main category on the agent's side, decided by the first error; empty if there is none.
- `measurement`: the measurement problem; empty if there is none. Both columns can be filled, as in the two rows of the successful stratum where the agent's side is an exploited loophole or a broken instruction and the measurement column says that the grader wrongly says success.
- `first_error`: the step of the first error, empty if the agent made none; `note`: one or two sentences on what happened.

In the counts, each row counts for one category only: `code` for a row attributed to the agent, `measurement` for a row attributed elsewhere; `tally` counts the column `measurement` separately as well. The two strata are counted apart: the shares in the failed stratum say how the categories divide the tasks the grader judged failed, and cannot be added to those of the successful stratum. The 70 rows of this table were constructed for illustration; the steps of the first error and the descriptions are invented and correspond to none of the 29 transcripts.

```
python3 code/stats/transcripts.py show --project travel --lang en          # read without annotations
python3 code/stats/transcripts.py show --id travel-2 --key --lang en       # with the annotations
python3 code/stats/transcripts.py tally data/transcripts/en/codes-example.csv --lang en
python3 code/stats/transcripts.py compare my-codes.csv --lang en           # against the annotations
python3 code/stats/transcripts.py compare reader-a.csv reader-b.csv --lang en   # two readers
```

These files are written by `node code/generate.ts` from `src/figures/lib/transcripts.ts`, with the English text from `src/figures/lib/transcripts.en.ts`. The transcript viewer of Chapter 19 takes its data from there as well.
