# Agent Evaluation

Measurement, System Design, and Practice by Domain

A coding agent scores 80% on a public benchmark, then spends three days in a company's
repository without producing one change that can be merged. The score was computed
correctly; it measured something other than what people took it for. This book treats
evaluating an AI agent as a measurement problem: start from the decision the evaluation has
to support, decide what to measure, then design the tasks, the environment, the grading,
the number of trials and the statistics that can carry that decision.

Read it at **https://changkun.de/agent-eval/en/**, or in Chinese at https://changkun.de/agent-eval/.

## Contents

43 chapters in eight parts, and nine appendices. Most chapters open with a dated public
case and end with a design exercise, done on one of five running projects: a coding agent, a
travel booking agent, an agent that runs a small business, a research agent, and a household
robot.

| Part | Subject | Chapters |
|---|---|---|
| 1 | Foundations: evaluation as measurement | 1 to 5 |
| 2 | Design: tasks, environments, the system under test, grading | 6 to 13 |
| 3 | Statistics and the interpretation of results | 14 to 20 |
| 4 | Evaluation infrastructure | 21 to 24 |
| 5 | Evaluation design by domain | 25 to 32 |
| 6 | Safety and adversarial conditions | 33 to 36 |
| 7 | Production and organizations | 37 to 39 |
| 8 | Open problems | 40 to 43 |

The appendices hold a design document template, a report checklist, a statistics reference,
catalogues of benchmarks and frameworks, adversarial tests for graders, a glossary, every
exercise worked out for every project, and an overview of standards and regulation.

## Run the companion code

The analysis scripts need Python 3.10 or later and numpy. The trial data in `data/` is
simulated from a fixed seed, with the true success rates in `truth.json`, so an estimate can
be checked against the truth. It says nothing about any real model.

```bash
python3 -m pip install -r code/requirements.txt
python3 code/stats/intervals.py data/coding --lang en
```

| Path | What it does |
|---|---|
| `code/first-run/` | Chapter 2's first evaluation: 20 bug-fixing tasks in the Inspect framework, with scripted agents that test the evaluation before any tokens are spent |
| `projects/` | Starter evaluations for the five running projects, each with tasks, an environment, graders and scripted agents that test them |
| `code/stats/` | The analyses of the statistics chapters and later ones, with their tests |
| `code/grader-tests/` | Chapter 10's adversarial tests of a grader |
| `code/swebench/`, `code/taubench/` | Analyses of public benchmark results, downloaded separately |
| `code/generate.ts` | The program that writes `data/` |
| `data/` | Simulated trials for the five projects, and constructed transcripts for chapter 19 |

Each directory has its own README, and a Chinese one, `README.zh.md`. The scripts print Chinese by
default and English with `--lang en`.

## Build the book

Node.js 24.2 or later, and [bookkit](https://github.com/changkun/bookkit), the engine that
builds the site, checked out beside this repository (`../bookkit`, at the commit
`book.config.ts` names, with `npm ci` run in it).

```bash
npm install
make dev      # http://localhost:4400, rebuilds on change
make build    # strict build into _site/
npm test      # types, unit tests, and generated files against their sources
tools/test-projects.sh   # the tests of the starter projects whose packages are installed
make check    # also loads every page in a headless Chromium
```

| Path | Content |
|---|---|
| `en/`, `zh/` | The text in English and in Chinese, one Markdown file per chapter, ordered by the `book.yml` beside it |
| `refs/` | The bibliography |
| `src/figures/` | The figures, one TypeScript module each; `lib/` holds the data of the catalogues and the exercises appendix |
| `tools/` | Checks on the text, and the generators of appendices 4, 5, 7, 8 and 9: change their data, then run the generator, never the generated tables |

## Corrections

Reports of errors, in the text, the exercises or the code, are welcome as
[issues](https://github.com/changkun/agent-eval/issues). Name the chapter or the command.

## License

The text (`en/`, `zh/`) is under CC BY-NC-SA 4.0 (`LICENSE-TEXT`); the code and data are under the
MIT License (`LICENSE`), except the digit images in `projects/research/`, which are under CC BY 4.0.
